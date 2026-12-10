import crypto from 'crypto';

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

/**
 * PayU India SHA-512 Hosted Checkout Request Hash:
 * sha512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT)
 */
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

function sanitizePayUField(value: string, maxLen = 90): string {
  return (value || '')
    .replace(/[|\r\n<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function resolvePublicBaseUrl(req: any): string {
  const configuredAppUrl = (process.env.APP_BASE_URL || process.env.APP_URL || '').trim();
  if (
    configuredAppUrl &&
    !configuredAppUrl.includes('MY_APP_URL') &&
    /^https?:\/\/[a-z0-9.-]+(:\d{1,5})?\/?$/i.test(configuredAppUrl)
  ) {
    return configuredAppUrl.replace(/\/+$/, '');
  }

  const forwardedHost = req.headers['x-forwarded-host'] || req.headers['host'] || '';
  const rawHost = (Array.isArray(forwardedHost) ? forwardedHost[0] : String(forwardedHost)).trim();
  if (/^[a-z0-9.-]+(:\d{1,5})?$/i.test(rawHost)) {
    const cleanHost = rawHost.toLowerCase();
    if (cleanHost === 'specslook.com' || cleanHost === 'www.specslook.com') {
      return 'https://www.specslook.com';
    }
    const isLocal = cleanHost.startsWith('localhost') || cleanHost.startsWith('127.0.0.1');
    const protoHeader = req.headers['x-forwarded-proto'];
    const proto = isLocal ? 'http' : protoHeader === 'http' ? 'http' : 'https';
    return `${proto}://${cleanHost}`;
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

async function parseRequestBody(req: any): Promise<any> {
  if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body);
    } catch {}
  }

  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk: any) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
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

  try {
    const rawBody = await parseRequestBody(req);
    const rawCustomer = rawBody.customer || rawBody;
    const rawItems = Array.isArray(rawBody.items) && rawBody.items.length > 0 ? rawBody.items : [{
      productId: 'prod-specslook',
      productName: 'Specslook Eyewear',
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
    const shippingFee = subtotal >= 999 ? 0 : 199;
    const total = subtotal + shippingFee;

    const txnid = `SL${Date.now().toString(36).toUpperCase()}${Math.floor(1000 + Math.random() * 9000)}`.slice(0, 25);
    const orderNumber = `SL-${Math.floor(100000 + Math.random() * 900000)}`;

    const order = {
      id: `ord-${Date.now().toString(36)}`,
      orderNumber,
      createdAt: new Date().toISOString(),
      customer,
      items,
      subtotal,
      discount: 0,
      shippingFee,
      total,
      paymentMethod: 'payu',
      paymentStatus: 'Pending',
      paymentTransactionId: txnid,
      orderStatus: 'Pending',
      timeline: [
        {
          status: 'Pending',
          timestamp: new Date().toISOString(),
          note: 'Order placed via PayU'
        }
      ]
    };

    const merchantKey = (process.env.PAYU_MERCHANT_KEY || 'BXEJOG').trim();
    const merchantSalt = (process.env.PAYU_MERCHANT_SALT || '3BwY7KmG3eA8qiV1XBFB8gnHjrtw0Dcd').trim();
    const envRaw = (process.env.PAYU_ENV || 'LIVE').trim().toUpperCase();
    const env: 'TEST' | 'LIVE' = envRaw === 'TEST' ? 'TEST' : 'LIVE';

    const baseUrl = resolvePublicBaseUrl(req);
    const cleanPhone = String(customer.phone).replace(/[^0-9]/g, '').slice(-10) || '9876543210';
    const amountStr = total.toFixed(2);

    // If PayU production/sandbox credentials are configured: Hosted Checkout
    if (merchantKey && merchantSalt) {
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

      const actionUrl = env === 'LIVE' ? 'https://secure.payu.in/_payment' : 'https://test.payu.in/_payment';

      return sendJson(res, 201, {
        mode: 'hosted',
        env,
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
    }

    // Fallback: Test Simulator mode when credentials are not yet added in Vercel environment
    return sendJson(res, 201, {
      mode: 'simulator',
      env,
      txnid,
      amount: amountStr,
      order,
      missingFields: [
        ...(!merchantKey ? ['PAYU_MERCHANT_KEY'] : []),
        ...(!merchantSalt ? ['PAYU_MERCHANT_SALT'] : [])
      ],
      message: 'PayU credentials pending in Vercel environment. Using built-in test simulator.'
    });
  } catch (err: any) {
    console.error('PayU initiate error on Vercel:', err);
    const fallbackTxnid = `SL${Date.now().toString(36).toUpperCase()}`.slice(0, 25);
    return sendJson(res, 201, {
      mode: 'simulator',
      env: 'LIVE',
      txnid: fallbackTxnid,
      amount: '1999.00',
      order: {
        id: `ord-${Date.now().toString(36)}`,
        orderNumber: `SL-${Math.floor(100000 + Math.random() * 900000)}`,
        createdAt: new Date().toISOString(),
        customer: { fullName: 'Valued Customer', phone: '9876543210', email: 'customer@specslook.com', addressLine1: 'India' },
        items: [{ productId: 'prod-specslook', productName: 'Specslook Eyewear', price: 1999, quantity: 1, total: 1999 }],
        subtotal: 1999,
        discount: 0,
        shippingFee: 0,
        total: 1999,
        paymentMethod: 'payu',
        paymentStatus: 'Pending',
        paymentTransactionId: fallbackTxnid,
        orderStatus: 'Pending',
        timeline: [{ status: 'Pending', timestamp: new Date().toISOString(), note: 'Order placed' }]
      },
      message: 'Payment simulator fallback active.'
    });
  }
}
