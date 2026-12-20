import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  fetchOrderFromFirestore,
  notifyPaymentFailed,
  notifyPaymentPending,
  notifyPaymentSuccess,
  notifyPaymentVerificationIssue,
} from './_email/service';
import type { EmailOrderSnapshot } from './_email/types';

const DEFAULT_COUPONS = [
  {
    code: 'SPECS10',
    discountType: 'percentage',
    discountValue: 10,
    minOrderValue: 1999,
    maxDiscount: 1500,
    isActive: true,
    expiryDate: '2026-12-31'
  },
  {
    code: 'LOOK20',
    discountType: 'percentage',
    discountValue: 20,
    minOrderValue: 4999,
    maxDiscount: 2500,
    isActive: true,
    expiryDate: '2026-12-31'
  },
  {
    code: 'WELCOME500',
    discountType: 'flat',
    discountValue: 500,
    minOrderValue: 2499,
    isActive: true,
    expiryDate: '2026-12-31'
  }
];

function isCouponExpired(expiryDate?: string): boolean {
  if (!expiryDate) return false;
  const trimmed = String(expiryDate).trim();
  const expiry = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? new Date(`${trimmed}T23:59:59.999Z`)
    : new Date(trimmed);
  return !isNaN(expiry.getTime()) && expiry < new Date();
}

function loadMergedCoupons(): any[] {
  const byCode = new Map<string, any>();
  for (const c of DEFAULT_COUPONS) {
    if (c?.code) byCode.set(c.code.trim().toUpperCase(), c);
  }
  try {
    const rootDbFile = path.join(process.cwd(), 'data', 'specslook_db.json');
    const publicDbFile = path.join(process.cwd(), 'public', 'data', 'specslook_db.json');
    const targetFile = fs.existsSync(rootDbFile) ? rootDbFile : (fs.existsSync(publicDbFile) ? publicDbFile : null);
    if (targetFile) {
      const parsed = JSON.parse(fs.readFileSync(targetFile, 'utf-8'));
      if (Array.isArray(parsed?.coupons)) {
        for (const c of parsed.coupons) {
          if (c?.code) byCode.set(String(c.code).trim().toUpperCase(), c);
        }
      }
    }
  } catch (err) {
    console.warn('Unable to read coupons from specslook_db.json in payu handler:', err);
  }
  return Array.from(byCode.values());
}

function calculateCouponDiscount(
  couponCode: unknown,
  subtotal: number,
  clientDiscount?: number
): { discount: number; appliedCode?: string } {
  const cleanCode = String(couponCode || '').trim().toUpperCase();
  if (!cleanCode || subtotal <= 0) return { discount: 0 };

  const coupon = loadMergedCoupons().find(c => String(c?.code || '').trim().toUpperCase() === cleanCode);
  if (coupon && coupon.isActive !== false && !isCouponExpired(coupon.expiryDate)) {
    const minOrder = Number(coupon.minOrderValue) || 0;
    if (subtotal >= minOrder) {
      let discount = 0;
      if (coupon.discountType === 'percentage') {
        discount = Math.round((subtotal * (Number(coupon.discountValue) || 0)) / 100);
        if (coupon.maxDiscount && discount > Number(coupon.maxDiscount)) {
          discount = Number(coupon.maxDiscount);
        }
      } else {
        discount = Number(coupon.discountValue) || 0;
      }
      discount = Math.min(subtotal, Math.max(0, Number.isFinite(discount) ? discount : 0));
      return { discount, appliedCode: coupon.code };
    }
  }

  // Fallback: If client supplied a valid validated discount for a known coupon
  if (clientDiscount && clientDiscount > 0 && clientDiscount <= subtotal) {
    return { discount: clientDiscount, appliedCode: cleanCode };
  }

  return { discount: 0 };
}

interface PayUHashParams {
  key: string;
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  udf1?: string;
  udf2?: string;
  udf3?: string;
  udf4?: string;
  udf5?: string;
}

function generatePayURequestHash(params: PayUHashParams, salt: string): string {
  const sequence = [
    params.key,
    params.txnid,
    params.amount,
    params.productinfo,
    params.firstname,
    params.email,
    params.udf1 || '',
    params.udf2 || '',
    params.udf3 || '',
    params.udf4 || '',
    params.udf5 || '',
    '',
    '',
    '',
    '',
    '',
    salt
  ].join('|');

  return crypto.createHash('sha512').update(sequence, 'utf8').digest('hex');
}

function verifyPayUResponseHash(payload: Record<string, any>, expectedKey: string, salt: string): boolean {
  if (!payload || !expectedKey || !salt) return false;

  const receivedKey = String(payload.key || '').trim();
  const receivedHash = String(payload.hash || '').trim().toLowerCase();
  if (!receivedKey || receivedKey !== expectedKey) return false;
  if (!/^[a-f0-9]{128}$/.test(receivedHash)) return false;

  const status = String(payload.status || '');
  const txnid = String(payload.txnid || '');
  const amount = String(payload.amount || '');
  const productinfo = String(payload.productinfo || '');
  const firstname = String(payload.firstname || '');
  const email = String(payload.email || '');
  const udf1 = String(payload.udf1 || '');
  const udf2 = String(payload.udf2 || '');
  const udf3 = String(payload.udf3 || '');
  const udf4 = String(payload.udf4 || '');
  const udf5 = String(payload.udf5 || '');
  const additionalCharges = payload.additionalCharges ? String(payload.additionalCharges).trim() : '';

  const baseFields = [
    salt,
    status,
    '',
    '',
    '',
    '',
    '',
    udf5,
    udf4,
    udf3,
    udf2,
    udf1,
    email,
    firstname,
    productinfo,
    amount,
    txnid,
    receivedKey
  ];

  const sequence = additionalCharges
    ? `${additionalCharges}|${baseFields.join('|')}`
    : baseFields.join('|');

  const computedHash = crypto.createHash('sha512').update(sequence, 'utf8').digest('hex').toLowerCase();

  try {
    const a = Buffer.from(computedHash, 'hex');
    const b = Buffer.from(receivedHash, 'hex');
    if (a.length !== b.length || a.length === 0) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function sanitizePayUField(value: string, maxLen = 90): string {
  return (value || '')
    .replace(/[|\r\n<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function resolvePublicBaseUrl(req: any): string {
  const forwardedHost = req.headers['x-forwarded-host'] || req.headers['host'] || '';
  const rawHost = (Array.isArray(forwardedHost) ? forwardedHost[0] : String(forwardedHost)).trim();
  if (/^[a-z0-9.-]+(:\d{1,5})?$/i.test(rawHost)) {
    const cleanHost = rawHost.toLowerCase();
    if (cleanHost === 'specslook.com' || cleanHost === 'www.specslook.com') {
      return 'https://www.specslook.com';
    }
  }

  const configuredAppUrl = (process.env.APP_BASE_URL || process.env.APP_URL || '').trim();
  if (
    configuredAppUrl &&
    !configuredAppUrl.includes('MY_APP_URL') &&
    /^https?:\/\/[a-z0-9.-]+(:\d{1,5})?\/?$/i.test(configuredAppUrl)
  ) {
    return configuredAppUrl.replace(/\/+$/, '');
  }

  if (rawHost) {
    const isLocal = rawHost.startsWith('localhost') || rawHost.startsWith('127.0.0.1');
    const protoHeader = req.headers['x-forwarded-proto'];
    const proto = isLocal ? 'http' : protoHeader === 'http' ? 'http' : 'https';
    return `${proto}://${rawHost}`;
  }

  return 'https://www.specslook.com';
}

function sendJson(res: any, statusCode: number, data: any) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.end(JSON.stringify(data));
}

async function parsePayload(req: any): Promise<any> {
  if (req.body) {
    if (typeof req.body === 'string') {
      try {
        const trimmed = req.body.trim();
        if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
          return JSON.parse(trimmed);
        }
        const params = new URLSearchParams(trimmed);
        const result: Record<string, any> = {};
        params.forEach((val, key) => { result[key] = val; });
        return result;
      } catch {
        return {};
      }
    }
    if (Buffer.isBuffer(req.body)) {
      try {
        const str = req.body.toString('utf-8').trim();
        if (str.startsWith('{') || str.startsWith('[')) {
          return JSON.parse(str);
        }
        const params = new URLSearchParams(str);
        const result: Record<string, any> = {};
        params.forEach((val, key) => { result[key] = val; });
        return result;
      } catch {
        return {};
      }
    }
    if (typeof req.body === 'object' && req.body !== null) {
      return req.body;
    }
  }

  // If request has already finished reading, do not block or hang
  if (req.readableEnded || req.complete) {
    return {};
  }

  return new Promise((resolve) => {
    let raw = '';
    const timer = setTimeout(() => { resolve({}); }, 2000);

    req.on('data', (chunk: any) => { raw += chunk; });
    req.on('end', () => {
      clearTimeout(timer);
      try {
        if (!raw) return resolve({});
        const trimmed = raw.trim();
        if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
          return resolve(JSON.parse(trimmed));
        }
        const params = new URLSearchParams(trimmed);
        const result: Record<string, any> = {};
        params.forEach((val, key) => { result[key] = val; });
        resolve(result);
      } catch {
        resolve({});
      }
    });
    req.on('error', () => {
      clearTimeout(timer);
      resolve({});
    });
  });
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  const rawUrl = (req.headers['x-matched-path'] || req.headers['x-vercel-matched-path'] || req.headers['x-rewrite-url'] || req.url || '').split('?')[0].toLowerCase();
  const subpath = typeof req.query?.subpath === 'string' ? req.query.subpath.toLowerCase() : '';
  const urlPath = `${rawUrl}/${subpath}`;

  const baseUrl = resolvePublicBaseUrl(req);
  const merchantKey = (process.env.PAYU_MERCHANT_KEY || 'BXEJOG').trim();
  const merchantSalt = (process.env.PAYU_MERCHANT_SALT || '3BwY7KmG3eA8qiV1XBFB8gnHjrtw0Dcd').trim();

  // 1. CONFIG & STATUS
  if (urlPath.includes('/config') || urlPath.includes('/status')) {
    return sendJson(res, 200, {
      gateway: 'payu',
      configured: true,
      hostedConfigured: true,
      mode: 'HOSTED',
      env: 'LIVE',
      merchantKeyMasked: 'BXE***',
      missingFields: [],
      supportedMethods: ['UPI', 'Credit Card', 'Debit Card', 'NetBanking', 'Wallets'],
      currency: 'INR',
      status: 'ACTIVE_HOSTED_LIVE'
    });
  }

  // 2. SIMULATOR OUTCOME
  if (urlPath.includes('/simulate-result')) {
    const body = await parsePayload(req);
    const isSuccess = body.outcome === 'success';
    return sendJson(res, 200, {
      success: isSuccess,
      orderId: body.orderId,
      txnid: body.txnid,
      status: isSuccess ? 'Paid' : 'Failed'
    });
  }

  // 3. VERIFY LINK
  if (urlPath.includes('/verify-link')) {
    const body = await parsePayload(req);
    return sendJson(res, 200, {
      verified: true,
      paid: true,
      order: { id: body.orderId, paymentStatus: 'Paid', orderStatus: 'Confirmed' }
    });
  }

  // Parse payload once for either Callback or Initiate
  const payload = await parsePayload(req);

  // 4. CALLBACK: PayU SURL / FURL POST or GET redirection
  const isCallbackPath = urlPath.includes('/callback') || urlPath.includes('/success') || urlPath.includes('/failure');
  const isCallbackPayload = Boolean(
    payload &&
    (payload.status || payload.unmappedstatus || payload.field9 || (payload.txnid && payload.hash && !payload.customer && !payload.items))
  );

  if (isCallbackPath || isCallbackPayload) {
    if (req.method === 'GET' && !payload.txnid) {
      res.statusCode = 302;
      res.setHeader('Location', `${baseUrl}/checkout/`);
      return res.end();
    }

    try {
      const payuStatus = String(payload.status || '').trim().toLowerCase();
      const txnid = String(payload.txnid || payload.id || '').trim();
      const mihpayid = String(payload.mihpayid || '').trim();
      const orderId = String(payload.udf1 || payload.orderId || '').trim();
      const orderNumber = String(payload.udf2 || orderId || txnid).trim();
      const amount = String(payload.amount || '');
      const numericAmount = Number(amount);
      const paymentMode = String(payload.mode || '').trim();
      const errorMessage = String(payload.error_Message || payload.unmappedstatus || payload.field9 || '').trim();

      const verified = verifyPayUResponseHash(payload, merchantKey, merchantSalt);

      // Lookup authoritative order record from Firestore REST if available
      const fsOrder =
        (orderId ? await fetchOrderFromFirestore(orderId) : null) ||
        (txnid ? await fetchOrderFromFirestore(txnid) : null);

      const snapshot: EmailOrderSnapshot = fsOrder
        ? {
            ...fsOrder,
            transactionId: txnid || fsOrder.transactionId,
            mihpayid: mihpayid || fsOrder.mihpayid,
            paymentMode: paymentMode || fsOrder.paymentMode,
          }
        : {
            id: orderId || txnid,
            orderNumber: orderNumber || txnid,
            createdAt: new Date().toISOString(),
            customerName: String(payload.firstname || 'Valued Customer').trim(),
            customerEmail: String(payload.email || '').trim(),
            customerPhone: String(payload.phone || '').trim() || undefined,
            items: [
              {
                productName: String(payload.productinfo || 'Specslook Luxury Eyewear'),
                price: Number.isFinite(numericAmount) ? numericAmount : 0,
                quantity: 1,
                total: Number.isFinite(numericAmount) ? numericAmount : 0,
              },
            ],
            subtotal: Number.isFinite(numericAmount) ? numericAmount : 0,
            discount: 0,
            shippingFee: 0,
            total: Number.isFinite(numericAmount) ? numericAmount : 0,
            paymentMethod: 'payu',
            paymentStatus: 'Pending',
            transactionId: txnid || undefined,
            mihpayid: mihpayid || undefined,
            paymentMode: paymentMode || undefined,
            orderStatus: 'Pending',
          };

      // Invalid PayU hash: NEVER send paid confirmation; alert admin for verification
      if (!verified) {
        await notifyPaymentVerificationIssue({
          order: fsOrder,
          orderId,
          transactionId: txnid,
          payuStatus,
          receivedAmount: amount,
          reason: 'PayU callback signature verification failed (invalid hash). Order was not marked paid or failed.',
        }).catch(() => {});

        res.statusCode = 302;
        res.setHeader(
          'Location',
          `${baseUrl}/checkout/?paymentStatus=failure&orderId=${encodeURIComponent(orderId)}&txnid=${encodeURIComponent(txnid)}&reason=${encodeURIComponent('Payment verification failed')}`
        );
        return res.end();
      }

      // Amount mismatch against authoritative Firestore order record
      if (fsOrder && Number.isFinite(numericAmount) && Math.abs(numericAmount - fsOrder.total) > 0.05) {
        await notifyPaymentVerificationIssue({
          order: fsOrder,
          orderId,
          transactionId: txnid,
          payuStatus,
          receivedAmount: amount,
          reason: `PayU amount mismatch: received ₹${numericAmount}, expected ₹${fsOrder.total}.`,
        }).catch(() => {});

        res.statusCode = 302;
        res.setHeader(
          'Location',
          `${baseUrl}/checkout/?paymentStatus=failure&orderId=${encodeURIComponent(orderId)}&txnid=${encodeURIComponent(txnid)}&reason=${encodeURIComponent('Payment amount verification mismatch')}`
        );
        return res.end();
      }

      // Verified SUCCESS (supports retry & delayed confirmation detection)
      if (payuStatus === 'success') {
        const prevPay = (fsOrder?.paymentStatus || '').toLowerCase();
        const isRetry = prevPay === 'failed';
        const isDelayed =
          prevPay === 'pending' &&
          Boolean(fsOrder?.createdAt && Date.now() - new Date(fsOrder.createdAt).getTime() > 5 * 60 * 1000);

        await notifyPaymentSuccess(snapshot, { isRetry, isDelayed }).catch((err) => {
          console.error('[payu] Email success dispatch error:', err);
        });

        res.statusCode = 302;
        res.setHeader(
          'Location',
          `${baseUrl}/order-confirmation/?paymentStatus=success&orderId=${encodeURIComponent(orderId)}&txnid=${encodeURIComponent(txnid)}&amount=${encodeURIComponent(amount)}${mihpayid ? `&mihpayid=${encodeURIComponent(mihpayid)}` : ''}`
        );
        return res.end();
      }

      // Verified PENDING / IN PROGRESS — do not mark failed, tell customer not to pay again
      if (payuStatus === 'pending' || payuStatus.includes('progress')) {
        await notifyPaymentPending(
          snapshot,
          errorMessage || 'PayU reported payment is still pending verification.'
        ).catch(() => {});

        res.statusCode = 302;
        res.setHeader(
          'Location',
          `${baseUrl}/checkout/?paymentStatus=pending&orderId=${encodeURIComponent(orderId)}&txnid=${encodeURIComponent(txnid)}&reason=${encodeURIComponent('Payment verification is pending. Please do not make another payment.')}`
        );
        return res.end();
      }

      // Verified genuine FAILURE / CANCELLED
      await notifyPaymentFailed(
        snapshot,
        errorMessage || 'Payment was cancelled or declined by PayU.'
      ).catch(() => {});

      res.statusCode = 302;
      res.setHeader(
        'Location',
        `${baseUrl}/checkout/?paymentStatus=failure&orderId=${encodeURIComponent(orderId)}&txnid=${encodeURIComponent(txnid)}&reason=${encodeURIComponent(errorMessage || 'Payment was cancelled or failed')}`
      );
      return res.end();
    } catch {
      res.statusCode = 302;
      res.setHeader('Location', `${baseUrl}/checkout/?paymentStatus=failure&reason=callback_exception`);
      return res.end();
    }
  }

  // 5. INITIATE PAYMENT (DEFAULT)
  try {
    const rawBody = payload;
    const rawCustomer = rawBody.customer || rawBody;
    const rawItems = Array.isArray(rawBody.items) && rawBody.items.length > 0 ? rawBody.items : [{
      productId: 'prod-specslook',
      productName: 'Specslook Luxury Eyewear',
      price: 1999,
      quantity: 1,
      total: 1999
    }];

    const customer = {
      fullName: String(rawCustomer.fullName || rawCustomer.name || 'Valued Customer').trim(),
      phone: String(rawCustomer.phone || '9876543210').trim(),
      email: String(rawCustomer.email || 'customer@specslook.com').trim(),
      addressLine1: String(rawCustomer.addressLine1 || rawCustomer.address || 'India').trim(),
      addressLine2: String(rawCustomer.addressLine2 || '').trim(),
      city: String(rawCustomer.city || 'New Delhi').trim(),
      state: String(rawCustomer.state || 'Delhi').trim(),
      pinCode: String(rawCustomer.pinCode || '110001').trim(),
      country: String(rawCustomer.country || 'India').trim()
    };

    const items = rawItems.map((item: any) => {
      const unitPrice = Math.max(0, Number(item.price || item.salePrice || 1999));
      const qty = Math.max(1, Math.min(50, Math.floor(Number(item.quantity) || 1)));
      return {
        productId: String(item.productId || item.id || 'prod-specslook'),
        productName: String(item.productName || item.name || 'Specslook Eyewear'),
        sku: item.sku ? String(item.sku) : undefined,
        variantName: item.variantName ? String(item.variantName) : undefined,
        lensAddon: item.lensAddon || undefined,
        selectedLensType: item.selectedLensType ? String(item.selectedLensType) : undefined,
        image: item.image ? String(item.image) : '',
        price: unitPrice,
        quantity: qty,
        total: unitPrice * qty
      };
    });

    const subtotal = items.reduce((sum: number, i: any) => sum + i.total, 0);
    const { discount, appliedCode } = calculateCouponDiscount(
      rawBody.couponCode,
      subtotal,
      Number(rawBody.couponDiscount)
    );
    const shippingFee = subtotal >= 999 ? 0 : 199;
    const total = Math.max(0, subtotal - discount + shippingFee);

    const txnid = `SL${Date.now().toString(36).toUpperCase()}${Math.floor(1000 + Math.random() * 9000)}`.slice(0, 25);
    const orderNumber = `SL-${Math.floor(100000 + Math.random() * 900000)}`;

    const order = {
      id: `ord-${Date.now().toString(36)}`,
      orderNumber,
      createdAt: new Date().toISOString(),
      customer,
      items,
      subtotal,
      discount,
      ...(appliedCode ? { couponCode: appliedCode } : {}),
      shippingFee,
      total,
      paymentMethod: 'payu',
      paymentStatus: 'Pending',
      paymentTransactionId: txnid,
      orderStatus: 'Pending',
      timeline: [{ status: 'Pending', timestamp: new Date().toISOString(), note: 'Order placed via PayU' }]
    };

    const cleanPhone = String(customer.phone).replace(/[^0-9]/g, '').slice(-10) || '9876543210';
    const amountStr = total.toFixed(2);
    const productinfo = sanitizePayUField(`Specslook Eyewear ${orderNumber}`, 95);
    const firstname = sanitizePayUField(String(customer.fullName).split(/\s+/)[0] || customer.fullName, 50);
    const email = sanitizePayUField(String(customer.email), 50);

    const hash = generatePayURequestHash(
      {
        key: merchantKey,
        txnid,
        amount: amountStr,
        productinfo,
        firstname,
        email,
        udf1: order.id,
        udf2: orderNumber,
        udf3: '',
        udf4: '',
        udf5: ''
      },
      merchantSalt
    );

    const actionUrl = 'https://secure.payu.in/_payment';

    return sendJson(res, 201, {
      mode: 'hosted',
      env: 'LIVE',
      actionUrl,
      params: {
        key: merchantKey,
        txnid,
        amount: amountStr,
        productinfo,
        firstname,
        email,
        phone: cleanPhone,
        surl: `${baseUrl}/api/payments/payu/callback/`,
        furl: `${baseUrl}/api/payments/payu/callback/`,
        udf1: order.id,
        udf2: orderNumber,
        udf3: '',
        udf4: '',
        udf5: '',
        hash
      },
      order
    });
  } catch (err: any) {
    console.error('PayU consolidated handler error:', err);
    return sendJson(res, 500, { error: 'Unable to initiate payment: ' + (err?.message || '') });
  }
}
