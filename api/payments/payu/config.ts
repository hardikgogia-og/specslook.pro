function sendJson(res: any, statusCode: number, data: any) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.end(JSON.stringify(data));
}

export default function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  const merchantKey = (process.env.PAYU_MERCHANT_KEY || 'BXEJOG').trim();
  const merchantSalt = (process.env.PAYU_MERCHANT_SALT || '3BwY7KmG3eA8qiV1XBFB8gnHjrtw0Dcd').trim();
  const envRaw = (process.env.PAYU_ENV || 'LIVE').trim().toUpperCase();
  const env = envRaw === 'TEST' ? 'TEST' : 'LIVE';

  const configured = Boolean(merchantKey && merchantSalt);
  const maskedKey = merchantKey
    ? `${merchantKey.slice(0, 3)}${'*'.repeat(Math.max(3, merchantKey.length - 3))}`
    : null;

  const missingFields: string[] = [];
  if (!merchantKey) missingFields.push('PAYU_MERCHANT_KEY');
  if (!merchantSalt) missingFields.push('PAYU_MERCHANT_SALT');

  return sendJson(res, 200, {
    gateway: 'payu',
    configured,
    hostedConfigured: configured,
    mode: configured ? 'HOSTED' : 'SIMULATOR',
    env,
    merchantKeyMasked: maskedKey,
    missingFields,
    supportedMethods: ['UPI', 'Credit Card', 'Debit Card', 'NetBanking', 'Wallets'],
    currency: 'INR',
    status: configured ? `ACTIVE_HOSTED_${env}` : 'PENDING_CREDENTIALS_SIMULATOR'
  });
}
