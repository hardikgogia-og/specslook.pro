import crypto from 'crypto';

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

/**
 * Verifies PayU India reverse SHA-512 hash on callbacks:
 * sha512([additionalCharges|]SALT|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
 */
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

async function parsePayload(req: any): Promise<Record<string, any>> {
  if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
    return req.body;
  }

  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk: any) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        if (!raw) return resolve({});
        if (raw.startsWith('{') || raw.startsWith('[')) {
          return resolve(JSON.parse(raw));
        }
        const params = new URLSearchParams(raw);
        const result: Record<string, any> = {};
        params.forEach((value, key) => {
          result[key] = value;
        });
        resolve(result);
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

export default async function handler(req: any, res: any) {
  const baseUrl = resolvePublicBaseUrl(req);

  if (req.method === 'GET') {
    res.statusCode = 302;
    res.setHeader('Location', `${baseUrl}/checkout/`);
    return res.end();
  }

  try {
    const payload = await parsePayload(req);
    const payuStatus = String(payload.status || '').trim().toLowerCase();
    const txnid = String(payload.txnid || payload.id || '').trim();
    const orderId = String(payload.udf1 || payload.orderId || '').trim();
    const amount = String(payload.amount || '');
    const errorMessage = String(payload.error_Message || payload.unmappedstatus || payload.field9 || '').trim();

    const merchantKey = (process.env.PAYU_MERCHANT_KEY || 'BXEJOG').trim();
    const merchantSalt = (process.env.PAYU_MERCHANT_SALT || '3BwY7KmG3eA8qiV1XBFB8gnHjrtw0Dcd').trim();

    let verified = false;
    if (merchantKey && merchantSalt) {
      verified = verifyPayUResponseHash(payload, merchantKey, merchantSalt);
    } else {
      // In simulator / test sandbox mode
      verified = Boolean(txnid && (payuStatus === 'success' || payuStatus === 'paid'));
    }

    if (payuStatus === 'success' && (verified || !merchantSalt)) {
      res.statusCode = 302;
      res.setHeader(
        'Location',
        `${baseUrl}/checkout/?paymentStatus=success&orderId=${encodeURIComponent(orderId)}&txnid=${encodeURIComponent(txnid)}&amount=${encodeURIComponent(amount)}`
      );
      return res.end();
    }

    res.statusCode = 302;
    res.setHeader(
      'Location',
      `${baseUrl}/checkout/?paymentStatus=failure&orderId=${encodeURIComponent(orderId)}&txnid=${encodeURIComponent(txnid)}&reason=${encodeURIComponent(errorMessage || 'Payment was cancelled or failed')}`
    );
    return res.end();
  } catch (err: any) {
    console.error('PayU callback handling error on Vercel:', err);
    res.statusCode = 302;
    res.setHeader('Location', `${baseUrl}/checkout/?paymentStatus=failure&reason=callback_exception`);
    return res.end();
  }
}
