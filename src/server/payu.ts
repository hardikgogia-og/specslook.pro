import crypto from 'crypto';
import type { Request } from 'express';

export interface PayUConfig {
  configured: boolean;
  hostedConfigured: boolean;
  oneApiConfigured: boolean;
  oauthCredentialsPresent: boolean;
  keyPresent: boolean;
  env: 'TEST' | 'LIVE';
  mode: 'HOSTED' | 'ONEAPI' | 'SIMULATOR';
  merchantKey: string;
  merchantSalt: string;
  clientId: string;
  clientSecret: string;
  merchantId: string;
  actionUrl: string;
  oauthUrl: string;
  oneApiBaseUrl: string;
  missingFields: string[];
}

function isUnmaskedSecret(val: string): boolean {
  const trimmed = (val || '').trim();
  if (!trimmed) return false;
  return true;
}

export function getPayUConfig(): PayUConfig {
  const merchantKey = (process.env.PAYU_MERCHANT_KEY || 'BXEJOG').trim();
  const rawSalt = (process.env.PAYU_MERCHANT_SALT || '3BwY7KmG3eA8qiV1XBFB8gnHjrtw0Dcd').trim();
  const merchantSalt = isUnmaskedSecret(rawSalt) ? rawSalt : '';

  const clientId = (process.env.PAYU_CLIENT_ID || 'cb38a92cd636e69459a94385bbfd1841c2766bf0309156ec16fee06209d76b36').trim();
  const rawClientSecret = (process.env.PAYU_CLIENT_SECRET || '8b00216345ff8319abf6caae978a02decbca0837fe3e12d5305f80969485d710').trim();
  const clientSecret = isUnmaskedSecret(rawClientSecret) ? rawClientSecret : '';
  const merchantId = (process.env.PAYU_MERCHANT_ID || '').trim();

  const envRaw = (process.env.PAYU_ENV || 'LIVE').trim().toUpperCase();
  const env: 'TEST' | 'LIVE' = envRaw === 'TEST' ? 'TEST' : 'LIVE';

  const keyPresent = Boolean(merchantKey);
  const hostedConfigured = Boolean(merchantKey && merchantSalt);
  const oauthCredentialsPresent = Boolean(clientId && clientSecret);
  const oneApiConfigured = Boolean(oauthCredentialsPresent && merchantId);
  const configured = hostedConfigured || oneApiConfigured;

  const mode: 'HOSTED' | 'ONEAPI' | 'SIMULATOR' = hostedConfigured
    ? 'HOSTED'
    : oneApiConfigured
      ? 'ONEAPI'
      : 'SIMULATOR';

  const missingFields: string[] = [];
  if (!hostedConfigured) {
    if (!merchantKey) missingFields.push('PAYU_MERCHANT_KEY');
    if (!merchantSalt) missingFields.push('PAYU_MERCHANT_SALT (copy full unmasked Salt from PayU Dashboard)');
  }
  if (!oneApiConfigured && oauthCredentialsPresent && !merchantId) {
    missingFields.push('PAYU_MERCHANT_ID (numeric MID if using Payment Links API)');
  }

  return {
    configured,
    hostedConfigured,
    oneApiConfigured,
    oauthCredentialsPresent,
    keyPresent,
    env,
    mode,
    merchantKey,
    merchantSalt,
    clientId,
    clientSecret,
    merchantId,
    actionUrl: env === 'LIVE' ? 'https://secure.payu.in/_payment' : 'https://test.payu.in/_payment',
    oauthUrl: env === 'LIVE' ? 'https://accounts.payu.in/oauth/token' : 'https://uat-accounts.payu.in/oauth/token',
    oneApiBaseUrl: env === 'LIVE' ? 'https://oneapi.payu.in' : 'https://uatoneapi.payu.in',
    missingFields
  };
}

export interface PayUHashParams {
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
 * Generates PayU India SHA-512 Hosted Checkout request hash:
 * sha512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT)
 */
export function generatePayURequestHash(params: PayUHashParams, salt: string): string {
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

/**
 * Verifies PayU India reverse SHA-512 hash on surl/furl/webhook callbacks using timingSafeEqual:
 * sha512([additionalCharges|]SALT|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
 */
export function verifyPayUResponseHash(
  payload: Record<string, any>,
  expectedKey: string,
  salt: string
): boolean {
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

// In-memory OAuth2 token cache for PayU OneAPI
let cachedOAuthToken: { token: string; expiresAt: number; env: string } | null = null;

export async function getPayUOAuthToken(cfg: PayUConfig): Promise<string> {
  if (!cfg.oauthCredentialsPresent) {
    throw new Error('PayU OAuth credentials (PAYU_CLIENT_ID / PAYU_CLIENT_SECRET) are not configured.');
  }

  const now = Date.now();
  if (cachedOAuthToken && cachedOAuthToken.env === cfg.env && cachedOAuthToken.expiresAt > now + 60_000) {
    return cachedOAuthToken.token;
  }

  const body = new URLSearchParams({
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    grant_type: 'client_credentials',
    scope: 'create_payment_links read_payment_links update_payment_links'
  });

  const res = await fetch(cfg.oauthUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.access_token) {
    throw new Error(data?.error_description || data?.error || `PayU OAuth token request failed (${res.status})`);
  }

  const expiresInSec = Number(data.expires_in) || 7200;
  cachedOAuthToken = {
    token: String(data.access_token),
    expiresAt: now + expiresInSec * 1000,
    env: cfg.env
  };

  return cachedOAuthToken.token;
}

export async function createPayUPaymentLink(
  cfg: PayUConfig,
  input: {
    invoiceNumber: string;
    amount: number;
    description: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    successURL: string;
    failureURL: string;
  }
): Promise<{ paymentLink: string; invoiceNumber: string }> {
  const token = await getPayUOAuthToken(cfg);
  const expiryDate = new Date(Date.now() + 24 * 60 * 60 * 1000)
    .toISOString()
    .replace('T', ' ')
    .slice(0, 19);

  const res = await fetch(`${cfg.oneApiBaseUrl}/payment-links`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      merchantId: cfg.merchantId,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      subAmount: input.amount,
      description: input.description,
      source: 'API',
      invoiceNumber: input.invoiceNumber,
      expiryDate,
      currency: 'INR',
      tax: 0,
      shippingCharge: 0,
      discount: 0,
      adjustment: 0,
      maxPaymentsAllowed: 1,
      isAmountFilledByCustomer: false,
      isPartialPaymentAllowed: false,
      viaEmail: false,
      viaSms: false,
      viaWhatsapp: false,
      successURL: input.successURL,
      failureURL: input.failureURL,
      customer: {
        name: input.customerName,
        email: input.customerEmail,
        phone: input.customerPhone
      }
    })
  });

  const data = await res.json().catch(() => null);
  const paymentLink = data?.result?.paymentLink || data?.result?.url;
  if (!res.ok || data?.status !== 0 || !paymentLink) {
    throw new Error(data?.message || `PayU Payment Link creation failed (${res.status})`);
  }

  return {
    paymentLink: String(paymentLink),
    invoiceNumber: String(data?.result?.invoiceNumber || input.invoiceNumber)
  };
}

export async function verifyPayUPaymentLinkStatus(
  cfg: PayUConfig,
  invoiceNumber: string
): Promise<{ paid: boolean; transactionId?: string; statusLabel?: string; amountPaid?: number }> {
  const token = await getPayUOAuthToken(cfg);
  const res = await fetch(
    `${cfg.oneApiBaseUrl}/payment-links/${encodeURIComponent(invoiceNumber)}/transactions`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        merchantId: cfg.merchantId,
        'Content-Type': 'application/json'
      }
    }
  );

  const data = await res.json().catch(() => null);
  if (!res.ok || data?.status !== 0) {
    throw new Error(data?.message || `PayU transaction verification failed (${res.status})`);
  }

  const list = Array.isArray(data?.result)
    ? data.result
    : Array.isArray(data?.result?.transactions)
      ? data.result.transactions
      : [];

  const successTxn = list.find((t: any) => String(t?.status || '').toLowerCase() === 'success');
  if (successTxn) {
    return {
      paid: true,
      transactionId: String(successTxn.mihpayid || successTxn.txnid || successTxn.id || invoiceNumber),
      statusLabel: String(successTxn.status || 'success'),
      amountPaid: Number(successTxn.amount || successTxn.netAmountDebit || 0)
    };
  }

  return {
    paid: false,
    statusLabel: list[0]?.status ? String(list[0].status) : 'pending'
  };
}

export function sanitizePayUField(value: string, maxLen = 90): string {
  return (value || '')
    .replace(/[|\r\n<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function resolvePublicBaseUrl(req: Request): string {
  const configuredAppUrl = (process.env.APP_BASE_URL || process.env.APP_URL || '').trim();
  if (
    configuredAppUrl &&
    !configuredAppUrl.includes('MY_APP_URL') &&
    /^https?:\/\/[a-z0-9.-]+(:\d{1,5})?\/?$/i.test(configuredAppUrl)
  ) {
    return configuredAppUrl.replace(/\/+$/, '');
  }

  const forwardedHost = req.headers['x-forwarded-host'] || req.headers.host || '';
  const rawHost = (Array.isArray(forwardedHost) ? forwardedHost[0] : String(forwardedHost)).trim();
  if (/^[a-z0-9.-]+(:\d{1,5})?$/i.test(rawHost)) {
    const cleanHost = rawHost.toLowerCase();
    if (cleanHost === 'specslook.com') {
      return 'https://www.specslook.com';
    }
    const isLocal = cleanHost.startsWith('localhost') || cleanHost.startsWith('127.0.0.1');
    const protoHeader = req.headers['x-forwarded-proto'];
    const proto = isLocal
      ? 'http'
      : protoHeader === 'http'
        ? 'http'
        : 'https';
    return `${proto}://${cleanHost}`;
  }

  return 'https://www.specslook.com';
}
