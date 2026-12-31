import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const MAIL_BRAND = {
  logo: 'https://www.specslook.com/shop-logopng-white.png',
  tracking: 'https://www.specslook.com/tracking/',
  checkout: 'https://www.specslook.com/checkout/',
  admin: 'https://www.specslook.com/admin/',
  supportEmail: 'info@specslook.com',
  supportPhone: '+91 83688 53448',
  defaultFrom: 'Specslook Orders <orders@specslook.com>',
  verifiedFallbackFrom: 'Specslook Orders <orders@send.specslook.com>',
  fsProject: 'aqueous-reflector-ngmzr',
  fsDb: 'ai-studio-specslook-d858a67c-a520-49d4-9478-73ef0b8b48b9',
};

function mailEsc(v: unknown): string {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function mailInr(n: number): string {
  const safe = Number.isFinite(n) ? n : 0;
  return `₹${safe.toLocaleString('en-IN', { minimumFractionDigits: safe % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
}

function mailValid(e?: string): boolean {
  return Boolean(e && e.length >= 5 && e.length <= 254 && !/[\r\n<>]/.test(e) && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim()));
}

async function sendStandaloneResend(to: string, subject: string, heading: string, summary: string, rows: Array<[string, string]>, idempotencyKey: string, opts?: { badge?: string; color?: string; ctaLabel?: string; ctaUrl?: string; isAdmin?: boolean }) {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey || !mailValid(to)) return;
  let from = (process.env.ORDER_FROM_EMAIL || MAIL_BRAND.defaultFrom).trim();
  const color = opts?.color || '#0A0A0A';
  const rowsHtml = rows.filter(([, v]) => Boolean(v)).map(([k, v]) => `<tr><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;">${mailEsc(k)}</td><td style="padding:7px 12px;border-bottom:1px solid #EFEFEF;font-size:13px;color:#0A0A0A;">${mailEsc(v)}</td></tr>`).join('');
  const ctaHtml = opts?.ctaLabel && opts?.ctaUrl ? `<div style="margin-top:20px;"><a href="${mailEsc(opts.ctaUrl)}" style="display:inline-block;background:#0A0A0A;color:#FFF;text-decoration:none;font-size:12px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;padding:12px 24px;">${mailEsc(opts.ctaLabel)}</a></div>` : '';
  const html = `<!DOCTYPE html><html><body style="margin:0;padding:24px 12px;background:#F4F4F5;font-family:-apple-system,Segoe UI,Arial,sans-serif;"><table width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFF;border:1px solid #E5E5E5;"><tr><td style="background:#0A0A0A;padding:20px;border-bottom:3px solid #DC2626;text-align:center;"><img src="${MAIL_BRAND.logo}" alt="Specslook" width="140" />${opts?.isAdmin ? '<div style="margin-top:6px;font-size:10px;color:#FCA5A5;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;">Admin Alert</div>' : ''}</td></tr><tr><td style="padding:26px;"><div style="display:inline-block;padding:4px 10px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;background:#F5F5F5;color:${color};border:1px solid #E5E5E5;">${mailEsc(opts?.badge || 'Specslook')}</div><h1 style="margin:12px 0 6px;font-size:21px;font-weight:900;color:#0A0A0A;">${mailEsc(heading)}</h1><p style="margin:0 0 16px;font-size:14px;color:#525252;line-height:1.6;">${mailEsc(summary)}</p><table width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #E5E5E5;background:#FAFAFA;">${rowsHtml}</table>${ctaHtml}</td></tr><tr><td style="background:#0A0A0A;color:#A3A3A3;padding:16px 24px;font-size:11px;">Specslook &bull; Online Prepaid Only (PayU) &bull; Support: ${MAIL_BRAND.supportEmail} &bull; ${MAIL_BRAND.supportPhone} &bull; Easy Returns</td></tr></table></body></html>`;
  const text = `${heading}\n${summary}\n\n${rows.filter(([, v]) => Boolean(v)).map(([k, v]) => `${k}: ${v}`).join('\n')}`;

  for (let i = 0; i < 2; i++) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({ from, to: [to.trim()], subject, html, text, reply_to: MAIL_BRAND.supportEmail }),
    });
    if (r.ok) return;
    const d = await r.json().catch(() => ({} as any));
    if (r.status === 403 && from !== MAIL_BRAND.verifiedFallbackFrom && String(d?.message || '').toLowerCase().includes('not verified')) {
      from = MAIL_BRAND.verifiedFallbackFrom;
      continue;
    }
    break;
  }
}

async function fetchFsOrderLite(id: string): Promise<{ id: string; orderNumber: string; total: number; customerName: string; customerEmail: string; customerPhone: string; payStatus: string; createdAt?: string } | null> {
  const clean = String(id || '').replace(/[^a-zA-Z0-9_\-]/g, '');
  if (clean.length < 3) return null;
  try {
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${MAIL_BRAND.fsProject}/databases/${MAIL_BRAND.fsDb}/documents/orders/${encodeURIComponent(clean)}`);
    if (!r.ok) return null;
    const d = (await r.json()) as { fields?: Record<string, any> };
    const f = d?.fields;
    if (!f) return null;
    return {
      id: clean,
      orderNumber: f.txnid?.stringValue || clean,
      total: Number(f.total?.integerValue ?? f.total?.doubleValue ?? 0) || 0,
      customerName: f.custName?.stringValue || 'Valued Customer',
      customerEmail: f.custEmail?.stringValue || '',
      customerPhone: f.custPhone?.stringValue || '',
      payStatus: (f.payStatus?.stringValue || 'pending').toLowerCase(),
      createdAt: f.createdAt?.timestampValue,
    };
  } catch {
    return null;
  }
}

function getAdminMailList(): string[] {
  return (process.env.ADMIN_NOTIFICATION_EMAIL || '').split(',').map((e) => e.trim()).filter(mailValid);
}

const DEFAULT_COUPONS = [
  {
    code: 'SPECS27',
    discountType: 'percentage',
    discountValue: 10,
    minOrderValue: 1999,
    isActive: true,
    expiryDate: '2027-12-31'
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
  subtotal: number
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

  // Never trust client-supplied discount values for unknown or ineligible coupons
  return { discount: 0 };
}

const KNOWN_LENS_ADDON_PRICES: Record<string, number> = {
  'none': 0,
  'sl-antiglare': 299,
  'sl-blupro': 499,
  'sl-bluultra': 899,
  'sl-photouv': 1299,
  'bf-hard-multicoat': 599,
  'bf-blupro': 999,
  'bf-bluultra': 1249,
  'prog-hmc': 1499,
  'prog-blupro': 2499,
  'prog-bluultra': 2999,
  'sg-standard': 0,
  'sg-single-uv400': 899,
  'sg-single-japanese': 1199,
  'sg-prog-regular': 2999,
  'sg-prog-goa-freeform': 4799,
};

function loadCatalogProductsMap(): Map<string, any> {
  const map = new Map<string, any>();
  try {
    const rootDbFile = path.join(process.cwd(), 'data', 'specslook_db.json');
    const publicDbFile = path.join(process.cwd(), 'public', 'data', 'specslook_db.json');
    const targetFile = fs.existsSync(rootDbFile) ? rootDbFile : (fs.existsSync(publicDbFile) ? publicDbFile : null);
    if (targetFile) {
      const parsed = JSON.parse(fs.readFileSync(targetFile, 'utf-8'));
      if (Array.isArray(parsed?.products)) {
        for (const p of parsed.products) {
          if (p?.id) map.set(String(p.id).toLowerCase(), p);
          if (p?.slug) map.set(String(p.slug).toLowerCase(), p);
          if (p?.sku) map.set(String(p.sku).toLowerCase(), p);
        }
      }
    }
  } catch (err) {
    console.warn('Unable to load product catalog for price validation:', err);
  }
  return map;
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
  const merchantKey = (process.env.PAYU_MERCHANT_KEY || '').trim();
  const merchantSalt = (process.env.PAYU_MERCHANT_SALT || '').trim();
  const payuEnv = (process.env.PAYU_ENV || 'LIVE').trim().toUpperCase() === 'TEST' ? 'TEST' : 'LIVE';
  const hostedConfigured = Boolean(merchantKey && merchantSalt);

  // 1. CONFIG & STATUS
  if (urlPath.includes('/config') || urlPath.includes('/status')) {
    return sendJson(res, 200, {
      gateway: 'payu',
      configured: hostedConfigured,
      hostedConfigured,
      mode: hostedConfigured ? 'HOSTED' : 'UNCONFIGURED',
      env: payuEnv,
      merchantKeyMasked: merchantKey ? `${merchantKey.slice(0, 3)}***` : '',
      missingFields: hostedConfigured ? [] : ['PAYU_MERCHANT_KEY', 'PAYU_MERCHANT_SALT'],
      supportedMethods: ['UPI', 'Credit Card', 'Debit Card', 'NetBanking', 'Wallets'],
      currency: 'INR',
      status: hostedConfigured ? `ACTIVE_HOSTED_${payuEnv}` : 'MISSING_CREDENTIALS'
    });
  }

  // 2. SIMULATOR OUTCOME (STRICTLY DISABLED IN LIVE/PRODUCTION OR WHEN KEYS ARE CONFIGURED)
  if (urlPath.includes('/simulate-result')) {
    if (hostedConfigured || payuEnv === 'LIVE' || process.env.NODE_ENV === 'production') {
      return sendJson(res, 403, {
        error: 'Test simulator is disabled in live production mode.'
      });
    }
    const body = await parsePayload(req);
    const isSuccess = body.outcome === 'success';
    return sendJson(res, 200, {
      success: isSuccess,
      orderId: body.orderId,
      txnid: body.txnid,
      status: isSuccess ? 'Paid' : 'Failed'
    });
  }

  // 3. VERIFY LINK (FAIL CLOSED — never blindly return paid: true)
  if (urlPath.includes('/verify-link')) {
    return sendJson(res, 501, {
      verified: false,
      paid: false,
      error: 'Payment link verification requires server-side PayU OneAPI credentials and cannot auto-confirm payments.'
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
      const productinfoResp = String(payload.productinfo || '').trim();
      const amount = String(payload.amount || '');
      const numericAmount = Number(amount);
      const paymentMode = String(payload.mode || '').trim();
      const errorMessage = String(payload.error_Message || payload.unmappedstatus || payload.field9 || '').trim();

      const isEyeTest =
        orderId.toLowerCase() === 'eyetest' ||
        productinfoResp.includes('Home Eye Test') ||
        txnid.startsWith('ET');

      const verified = verifyPayUResponseHash(payload, merchantKey, merchantSalt);

      if (isEyeTest) {
        const custEmail = String(payload.email || '').trim();
        const custName = String(payload.firstname || 'Valued Customer').trim();
        const custPhone = String(payload.udf5 || payload.phone || '').trim();
        const slotInfo = String(payload.udf2 || '').trim();
        const cityInfo = String(payload.udf3 || '').trim();
        const addrInfo = String(payload.udf4 || '').trim();
        const txnRef = mihpayid || txnid;
        const admins = getAdminMailList();

        if (!verified || (Number.isFinite(numericAmount) && Math.abs(numericAmount - 49) > 0.05)) {
          res.statusCode = 302;
          res.setHeader(
            'Location',
            `${baseUrl}/home/home-eyetest/?status=failure&txnid=${encodeURIComponent(txnid)}&reason=${encodeURIComponent('Payment verification failed. Please retry.')}`
          );
          return res.end();
        }

        if (payuStatus === 'success') {
          await Promise.all([
            sendStandaloneResend(
              custEmail,
              `Home Eye Test Confirmed (${txnRef}) | Specslook`,
              `Home Eye Test Confirmed, ${custName.split(/\s+/)[0]}!`,
              'Your ₹49 online payment via PayU is verified. Our optometrist coordinator will call you shortly to confirm your visit.',
              [
                ['Transaction Ref', txnRef],
                ['Amount Paid', '₹49 (90% OFF — Regular ₹499)'],
                ['Preferred Slot', slotInfo],
                ['Location', [addrInfo, cityInfo].filter(Boolean).join(', ')],
                ['Phone', custPhone]
              ],
              `eyetest-confirm:${txnRef}:${custEmail}`,
              { badge: 'Eye Test Confirmed', color: '#065F46' }
            ),
            ...admins.map((a) =>
              sendStandaloneResend(
                a,
                `[ADMIN] New ₹49 Home Eye Test Booking: ${custName}`,
                'New Home Eye Test Paid',
                'Verified ₹49 PayU booking received.',
                [
                  ['Transaction Ref', txnRef],
                  ['Customer', custName],
                  ['Phone', custPhone],
                  ['Email', custEmail],
                  ['Slot', slotInfo],
                  ['Address', [addrInfo, cityInfo].filter(Boolean).join(', ')]
                ],
                `eyetest-admin:${txnRef}:${a}`,
                { badge: 'Home Eye Test', color: '#065F46', isAdmin: true }
              )
            )
          ]).catch(() => {});

          res.statusCode = 302;
          res.setHeader(
            'Location',
            `${baseUrl}/home/home-eyetest/?status=success&txnid=${encodeURIComponent(txnRef)}&amount=49.00`
          );
          return res.end();
        }

        const failReason = errorMessage || 'Payment was cancelled or failed. Please try again.';
        res.statusCode = 302;
        res.setHeader(
          'Location',
          `${baseUrl}/home/home-eyetest/?status=failure&txnid=${encodeURIComponent(txnid)}&reason=${encodeURIComponent(failReason)}`
        );
        return res.end();
      }

      // Lookup authoritative order record from Firestore REST if available
      const fsOrder =
        (orderId ? await fetchFsOrderLite(orderId) : null) ||
        (txnid ? await fetchFsOrderLite(txnid) : null);

      const custEmail = fsOrder?.customerEmail || String(payload.email || '').trim();
      const custName = fsOrder?.customerName || String(payload.firstname || 'Valued Customer').trim();
      const custPhone = fsOrder?.customerPhone || String(payload.phone || '').trim();
      const ordRef = fsOrder?.orderNumber || orderNumber || txnid;
      const ordTotal = fsOrder?.total || (Number.isFinite(numericAmount) ? numericAmount : 0);
      const txnRef = mihpayid || txnid || ordRef;
      const admins = getAdminMailList();

      // Invalid PayU hash: NEVER send paid confirmation; alert admin
      if (!verified) {
        await Promise.all(
          admins.map((a) =>
            sendStandaloneResend(
              a,
              `[ADMIN] Payment Verification Issue: ${ordRef}`,
              'Payment Verification Issue',
              'PayU callback signature verification failed (invalid hash). Order was not marked paid or failed.',
              [['Order ID', orderId || ordRef], ['Txn ID', txnid], ['Reported Status', payuStatus], ['Reported Amount', amount]],
              `payu-badhash:${txnid || orderId}:${a}`,
              { badge: 'Verification Alert', color: '#991B1B', ctaLabel: 'Open Admin', ctaUrl: MAIL_BRAND.admin, isAdmin: true }
            )
          )
        ).catch(() => {});
        res.statusCode = 302;
        res.setHeader(
          'Location',
          `${baseUrl}/checkout/?paymentStatus=failure&orderId=${encodeURIComponent(orderId)}&txnid=${encodeURIComponent(txnid)}&reason=${encodeURIComponent('Payment verification failed')}`
        );
        return res.end();
      }

      // Amount mismatch against authoritative Firestore order record
      if (fsOrder && Number.isFinite(numericAmount) && Math.abs(numericAmount - fsOrder.total) > 0.05) {
        await Promise.all(
          admins.map((a) =>
            sendStandaloneResend(
              a,
              `[ADMIN] Payment Amount Mismatch: ${ordRef}`,
              'Payment Amount Mismatch',
              `Received ₹${numericAmount}, expected ₹${fsOrder.total}. Manually verify in PayU before fulfilling.`,
              [['Order ID', ordRef], ['Txn ID', txnid], ['Expected', mailInr(fsOrder.total)], ['Received', mailInr(numericAmount)]],
              `payu-mismatch:${txnid || orderId}:${a}`,
              { badge: 'Verification Alert', color: '#991B1B', ctaLabel: 'Open Admin', ctaUrl: MAIL_BRAND.admin, isAdmin: true }
            )
          )
        ).catch(() => {});
        res.statusCode = 302;
        res.setHeader(
          'Location',
          `${baseUrl}/checkout/?paymentStatus=failure&orderId=${encodeURIComponent(orderId)}&txnid=${encodeURIComponent(txnid)}&reason=${encodeURIComponent('Payment amount verification mismatch')}`
        );
        return res.end();
      }

      // Verified SUCCESS
      if (payuStatus === 'success') {
        const isRetry = fsOrder?.payStatus === 'failed';
        const isDelayed = fsOrder?.payStatus === 'pending' && Boolean(fsOrder?.createdAt && Date.now() - new Date(fsOrder.createdAt).getTime() > 5 * 60 * 1000);
        const heading = isRetry ? 'Payment Retry Confirmed' : isDelayed ? 'Order Confirmed After Verification' : `Thank You, ${custName.split(/\s+/)[0]}`;
        await Promise.all([
          sendStandaloneResend(
            custEmail,
            `Order Confirmed: ${ordRef} | Specslook`,
            heading,
            `Your online prepaid payment of ${mailInr(ordTotal)} via PayU has been verified.`,
            [['Order Number', ordRef], ['Amount Paid', mailInr(ordTotal)], ['Transaction Ref', txnRef], ['Payment Method', `Online Prepaid (PayU${paymentMode ? ` • ${paymentMode}` : ''})`], ['Status', 'Paid & Verified']],
            `payu-confirm:${ordRef}:${custEmail}`,
            { badge: 'Order Confirmed', color: '#065F46', ctaLabel: 'Track Your Order', ctaUrl: MAIL_BRAND.tracking }
          ),
          ...admins.map((a) =>
            sendStandaloneResend(
              a,
              `[ADMIN] New Paid Order: ${ordRef} (${mailInr(ordTotal)})`,
              'New Paid Order Verified',
              `Verified PayU payment received from ${custName}.`,
              [['Order Number', ordRef], ['Customer', custName], ['Email', custEmail], ['Phone', custPhone], ['Total', mailInr(ordTotal)], ['Txn Ref', txnRef]],
              `payu-admin-paid:${ordRef}:${a}`,
              { badge: 'New Paid Order', color: '#065F46', ctaLabel: 'Open Admin', ctaUrl: MAIL_BRAND.admin, isAdmin: true }
            )
          ),
        ]).catch(() => {});

        res.statusCode = 302;
        res.setHeader(
          'Location',
          `${baseUrl}/order-confirmation/?paymentStatus=success&orderId=${encodeURIComponent(orderId)}&txnid=${encodeURIComponent(txnid)}&amount=${encodeURIComponent(amount)}${mihpayid ? `&mihpayid=${encodeURIComponent(mihpayid)}` : ''}`
        );
        return res.end();
      }

      // Verified PENDING
      if (payuStatus === 'pending' || payuStatus.includes('progress')) {
        await Promise.all([
          sendStandaloneResend(
            custEmail,
            `Payment Pending Verification — ${ordRef} | Specslook`,
            'Payment Verification In Progress',
            'We are confirming your transaction with PayU. Please do NOT make another payment until this status is confirmed.',
            [['Order Number', ordRef], ['Amount', mailInr(ordTotal)], ['Txn Ref', txnRef], ['Status', 'Pending Verification']],
            `payu-pending:${txnRef}:${custEmail}`,
            { badge: 'Verification Pending', color: '#92400E', ctaLabel: 'Check Order Status', ctaUrl: MAIL_BRAND.tracking }
          ),
          ...admins.map((a) =>
            sendStandaloneResend(
              a,
              `[ADMIN] Payment Pending: ${ordRef}`,
              'PayU Payment Pending',
              'Transaction awaiting verification. Do not fulfill yet.',
              [['Order Number', ordRef], ['Customer', custName], ['Total', mailInr(ordTotal)], ['Txn Ref', txnRef]],
              `payu-admin-pending:${txnRef}:${a}`,
              { badge: 'Pending', color: '#92400E', ctaLabel: 'Open Admin', ctaUrl: MAIL_BRAND.admin, isAdmin: true }
            )
          ),
        ]).catch(() => {});

        res.statusCode = 302;
        res.setHeader(
          'Location',
          `${baseUrl}/checkout/?paymentStatus=pending&orderId=${encodeURIComponent(orderId)}&txnid=${encodeURIComponent(txnid)}&reason=${encodeURIComponent('Payment verification is pending. Please do not make another payment.')}`
        );
        return res.end();
      }

      // Verified FAILURE
      const failReason = errorMessage || 'Payment was cancelled or declined by PayU.';
      await Promise.all([
        sendStandaloneResend(
          custEmail,
          `Payment Unsuccessful — ${ordRef} | Specslook`,
          'We Could Not Complete Your Payment',
          'Your online PayU payment was not completed. If debited, your bank normally reverses it within 3–5 business days.',
          [['Order Ref', ordRef], ['Amount', mailInr(ordTotal)], ['Txn Ref', txnRef], ['Details', failReason]],
          `payu-failed:${txnRef}:${custEmail}`,
          { badge: 'Payment Failed', color: '#991B1B', ctaLabel: 'Return to Checkout', ctaUrl: MAIL_BRAND.checkout }
        ),
        ...admins.map((a) =>
          sendStandaloneResend(
            a,
            `[ADMIN] Payment Failed: ${ordRef}`,
            'PayU Payment Failed',
            failReason,
            [['Order Ref', ordRef], ['Customer', custName], ['Total', mailInr(ordTotal)], ['Txn Ref', txnRef]],
            `payu-admin-failed:${txnRef}:${a}`,
            { badge: 'Failed', color: '#991B1B', ctaLabel: 'Open Admin', ctaUrl: MAIL_BRAND.admin, isAdmin: true }
          )
        ),
      ]).catch(() => {});

      res.statusCode = 302;
      res.setHeader(
        'Location',
        `${baseUrl}/checkout/?paymentStatus=failure&orderId=${encodeURIComponent(orderId)}&txnid=${encodeURIComponent(txnid)}&reason=${encodeURIComponent(failReason)}`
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
    const isEyeTestBooking =
      rawBody.type === 'eyetest' ||
      rawBody.bookingType === 'eyetest' ||
      String(rawBody.productinfo || '').includes('Home Eye Test');

    if (isEyeTestBooking) {
      const cust = rawBody.customer || rawBody;
      const fullName = sanitizePayUField(String(cust.fullName || cust.name || 'Valued Customer'), 60);
      const firstname = sanitizePayUField(fullName.split(/\s+/)[0] || fullName, 50);
      const email = sanitizePayUField(String(cust.email || 'customer@specslook.com'), 50);
      const cleanPhone = String(cust.phone || '').replace(/[^0-9]/g, '').slice(-10) || '9876543210';
      const preferredDate = String(rawBody.preferredDate || cust.preferredDate || '').trim();
      const preferredSlot = String(rawBody.preferredSlot || rawBody.preferredTime || cust.preferredSlot || '').trim();
      const city = String(cust.city || rawBody.city || 'Delhi NCR').trim();
      const pinCode = String(cust.pinCode || cust.pincode || rawBody.pincode || '').trim();
      const address = String(cust.address || cust.addressLine1 || rawBody.address || '').trim();

      const txnid = `ET${Date.now().toString(36).toUpperCase()}${Math.floor(1000 + Math.random() * 9000)}`.slice(0, 25);
      const amountStr = '49.00'; // Authoritative locked server-side price
      const productinfo = 'Specslook Home Eye Test Booking';
      const udf1 = 'eyetest';
      const udf2 = sanitizePayUField(`${preferredDate} ${preferredSlot}`.trim(), 80);
      const udf3 = sanitizePayUField(`${city} ${pinCode}`.trim(), 80);
      const udf4 = sanitizePayUField(address, 80);
      const udf5 = cleanPhone;

      const hash = generatePayURequestHash(
        {
          key: merchantKey,
          txnid,
          amount: amountStr,
          productinfo,
          firstname,
          email,
          udf1,
          udf2,
          udf3,
          udf4,
          udf5
        },
        merchantSalt
      );

      return sendJson(res, 201, {
        mode: 'hosted',
        env: 'LIVE',
        actionUrl: 'https://secure.payu.in/_payment',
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
          udf1,
          udf2,
          udf3,
          udf4,
          udf5,
          hash
        }
      });
    }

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

    if (!hostedConfigured) {
      return sendJson(res, 503, {
        error: 'PayU payment gateway credentials are not configured on the server. Please set PAYU_MERCHANT_KEY and PAYU_MERCHANT_SALT.'
      });
    }

    const catalogMap = loadCatalogProductsMap();
    const items = rawItems.map((item: any) => {
      const lookupKey = String(item.productId || item.id || item.sku || '').trim().toLowerCase();
      const dbProduct = catalogMap.get(lookupKey);
      const lensId = String(item.lensAddon?.id || 'none').trim().toLowerCase();
      const authoritativeLensPrice = Object.prototype.hasOwnProperty.call(KNOWN_LENS_ADDON_PRICES, lensId)
        ? KNOWN_LENS_ADDON_PRICES[lensId]
        : 0;

      const authoritativeBasePrice = dbProduct
        ? Math.max(
            0,
            Number(
              typeof dbProduct.salePrice === 'number' && dbProduct.salePrice > 0 && dbProduct.salePrice < dbProduct.price
                ? dbProduct.salePrice
                : dbProduct.price
            )
          )
        : Math.max(0, Number(item.price || item.salePrice || 1999));

      const unitPrice = dbProduct
        ? authoritativeBasePrice + authoritativeLensPrice
        : authoritativeBasePrice;
      const qty = Math.max(1, Math.min(50, Math.floor(Number(item.quantity) || 1)));
      return {
        productId: String(dbProduct?.id || item.productId || item.id || 'prod-specslook'),
        productName: String(dbProduct?.name || item.productName || item.name || 'Specslook Eyewear'),
        sku: dbProduct?.sku || (item.sku ? String(item.sku) : undefined),
        variantName: item.variantName ? String(item.variantName) : undefined,
        lensAddon: item.lensAddon ? { ...item.lensAddon, price: authoritativeLensPrice } : undefined,
        selectedLensType: item.selectedLensType ? String(item.selectedLensType) : undefined,
        image: item.image ? String(item.image) : (dbProduct?.images?.[0] || ''),
        price: unitPrice,
        quantity: qty,
        total: unitPrice * qty,
        ...(item.isPreBook
          ? {
              isPreBook: true,
              restockDate: item.restockDate ? String(item.restockDate) : undefined,
              dispatchNote: item.dispatchNote ? String(item.dispatchNote) : undefined
            }
          : {})
      };
    });

    const subtotal = items.reduce((sum: number, i: any) => sum + i.total, 0);
    const { discount, appliedCode } = calculateCouponDiscount(
      rawBody.couponCode,
      subtotal
    );
    const shippingFee = subtotal >= 999 ? 0 : 99;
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
