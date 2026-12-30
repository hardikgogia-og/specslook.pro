import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

// Standalone Vercel Serverless Mail Delivery System (Resend REST API)
// Zero relative imports so it executes cleanly under Node ESM ("type": "module") on Vercel.

const BRAND = {
  name: 'Specslook',
  websiteUrl: 'https://www.specslook.com',
  trackingUrl: 'https://www.specslook.com/tracking/',
  checkoutUrl: 'https://www.specslook.com/checkout/',
  adminDashboardUrl: 'https://www.specslook.com/admin/',
  logoDarkBgUrl: 'https://www.specslook.com/shop-logopng-white.png',
  supportEmail: 'info@specslook.com',
  supportPhone: '+91 83688 53448',
  supportWhatsAppUrl: 'https://wa.me/918368853448',
  address: 'Specslook, Dreamz Mall, Sec 4-7 Circle, Gurugram, Haryana - 122001, India',
  returnPolicy: 'Easy Returns',
  warranty: 'Up to 1-Year Mfg. Defect Warranty',
  defaultFrom: 'Specslook Orders <orders@specslook.com>',
  verifiedFallbackFrom: 'Specslook Orders <orders@send.specslook.com>',
  firestoreProjectId: 'aqueous-reflector-ngmzr',
  firestoreDatabaseId: 'ai-studio-specslook-d858a67c-a520-49d4-9478-73ef0b8b48b9',
};

const DEFAULT_ADMIN_EMAILS = [
  'hardikgogia175@gmail.com',
  'honeygogia@specslook.com',
  'honey@specslook.com',
];

const PUBLIC_FIREBASE_API_KEY = 'AIzaSyCTEDJ24U1fXvBdVrMq7PFFU2LNRBEHF_w';
const LOG_FILE = path.join(process.cwd(), 'data', 'email_logs.json');
const MAX_LOGS = 500;

interface EmailLogEntry {
  idempotencyKey: string;
  event: string;
  role: 'customer' | 'admin';
  orderId?: string;
  transactionId?: string;
  recipient: string;
  subject: string;
  status: 'sending' | 'sent' | 'failed' | 'skipped';
  attempts: number;
  resendMessageId?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

interface OrderSnapshot {
  id: string;
  orderNumber: string;
  createdAt?: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress?: string;
  city?: string;
  items: Array<{ productName: string; quantity: number; price: number; total: number; selectedLensType?: string }>;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  paymentStatus: string;
  orderStatus: string;
  transactionId?: string;
  mihpayid?: string;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  estimatedDeliveryDate?: string;
}

const memoryLogs = new Map<string, EmailLogEntry>();
const supportRateWindow = new Map<string, { count: number; resetAt: number }>();
let loadedFromDisk = false;

function ensureLogsLoaded() {
  if (loadedFromDisk) return;
  loadedFromDisk = true;
  try {
    if (fs.existsSync(LOG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(LOG_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item?.idempotencyKey) memoryLogs.set(item.idempotencyKey, item);
        }
      }
    }
  } catch {
    // Graceful no-op on read-only fs
  }
}

function saveLogs() {
  try {
    const dir = path.dirname(LOG_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const list = Array.from(memoryLogs.values())
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, MAX_LOGS);
    fs.writeFileSync(LOG_FILE, JSON.stringify(list, null, 2), 'utf-8');
  } catch {
    // Read-only serverless filesystem (Vercel)
  }
}

function isValidEmail(val?: string | null): boolean {
  if (!val) return false;
  const s = String(val).trim();
  if (s.length < 5 || s.length > 254 || /[\r\n<>]/.test(s)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
}

function esc(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const u = new URL(String(raw).trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}

function inr(amount?: number | null): string {
  const n = Number(amount);
  const safe = Number.isFinite(n) ? n : 0;
  return `₹${safe.toLocaleString('en-IN', { minimumFractionDigits: safe % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
}

function getEnvConfig() {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const fromEmail = (process.env.ORDER_FROM_EMAIL || BRAND.defaultFrom).trim();
  const adminEmails = (process.env.ADMIN_NOTIFICATION_EMAIL || '')
    .split(',')
    .map((e) => e.trim())
    .filter((e) => isValidEmail(e));
  return { apiKey, fromEmail, adminEmails, configured: Boolean(apiKey) };
}

function getAllowedAdminEmails(): Set<string> {
  const fromEnv = (process.env.ADMIN_ALLOWED_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ADMIN_EMAILS, ...fromEnv]);
}

function trackingUrlFor(courier?: string, awb?: string, explicit?: string): string | undefined {
  const s = safeUrl(explicit);
  if (s) return s;
  const clean = (awb || '').trim();
  if (!clean) return undefined;
  const c = (courier || '').toLowerCase();
  if (c.includes('bluedart') || c.includes('blue dart')) return `https://www.bluedart.com/tracking?trackNumber=${encodeURIComponent(clean)}`;
  if (c.includes('delhivery')) return `https://www.delhivery.com/track/package/${encodeURIComponent(clean)}`;
  if (c.includes('dtdc')) return 'https://www.dtdc.in/tracking.asp';
  if (c.includes('ecom')) return `https://ecomexpress.in/tracking/?awb_field=${encodeURIComponent(clean)}`;
  if (c.includes('xpressbees')) return `https://www.xpressbees.com/track?awb=${encodeURIComponent(clean)}`;
  if (c.includes('shiprocket')) return `https://shiprocket.co/tracking/${encodeURIComponent(clean)}`;
  return undefined;
}

function renderLayout(opts: {
  badge: string;
  badgeColor: 'red' | 'green' | 'amber' | 'neutral';
  heading: string;
  subheading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  isAdmin?: boolean;
}): string {
  const colors = {
    red: { bg: '#FEF2F2', fg: '#991B1B', bd: '#FECACA' },
    green: { bg: '#ECFDF5', fg: '#065F46', bd: '#A7F3D0' },
    amber: { bg: '#FFFBEB', fg: '#92400E', bd: '#FDE68A' },
    neutral: { bg: '#F5F5F5', fg: '#171717', bd: '#E5E5E5' },
  }[opts.badgeColor];
  const cta = opts.ctaLabel && safeUrl(opts.ctaUrl)
    ? `<div style="margin-top:22px;"><a href="${esc(safeUrl(opts.ctaUrl))}" style="display:inline-block;background:#0A0A0A;color:#FFFFFF;text-decoration:none;font-size:12px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;padding:13px 26px;">${esc(opts.ctaLabel)}</a></div>`
    : '';
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#F4F4F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#171717;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
<tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#FFFFFF;border:1px solid #E5E5E5;">
<tr><td style="background:#0A0A0A;padding:22px 28px;border-bottom:3px solid #DC2626;text-align:center;">
<img src="${esc(BRAND.logoDarkBgUrl)}" alt="Specslook" width="145" style="display:block;margin:0 auto;max-width:145px;height:auto;" />
${opts.isAdmin ? '<div style="margin-top:8px;font-size:10px;color:#FCA5A5;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;">Admin Operations Alert</div>' : ''}
</td></tr>
<tr><td style="padding:28px;">
<span style="display:inline-block;padding:4px 10px;font-size:10px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;background:${colors.bg};color:${colors.fg};border:1px solid ${colors.bd};">${esc(opts.badge)}</span>
<h1 style="margin:14px 0 6px;font-size:22px;font-weight:900;color:#0A0A0A;">${esc(opts.heading)}</h1>
<p style="margin:0 0 18px;font-size:14px;color:#525252;line-height:1.6;">${esc(opts.subheading)}</p>
${opts.bodyHtml}
${cta}
</td></tr>
<tr><td style="background:#0A0A0A;color:#A3A3A3;padding:20px 28px;font-size:11px;line-height:1.6;">
<div style="color:#FFFFFF;font-weight:700;margin-bottom:4px;">${esc(BRAND.name)} &bull; Online Prepaid Only (PayU)</div>
<div>${esc(BRAND.address)}</div>
<div style="margin-top:6px;">Support: ${esc(BRAND.supportEmail)} &bull; ${esc(BRAND.supportPhone)} &bull; ${esc(BRAND.returnPolicy)} &bull; ${esc(BRAND.warranty)}</div>
</td></tr></table></td></tr></table></body></html>`;
}

function renderMeta(rows: Array<{ label: string; value?: string; mono?: boolean }>): string {
  const valid = rows.filter((r) => Boolean(r.value));
  if (!valid.length) return '';
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #E5E5E5;background:#FAFAFA;margin:12px 0;">${valid.map((r) => `<tr><td style="padding:8px 12px;border-bottom:1px solid #EFEFEF;font-size:11px;font-weight:700;text-transform:uppercase;color:#737373;width:38%;">${esc(r.label)}</td><td style="padding:8px 12px;border-bottom:1px solid #EFEFEF;font-size:13px;color:#0A0A0A;${r.mono ? 'font-family:monospace;' : ''}">${esc(r.value)}</td></tr>`).join('')}</table>`;
}

function renderItems(order: OrderSnapshot): string {
  const rows = order.items.map((it) => `<tr><td style="padding:8px 10px;border-bottom:1px solid #EFEFEF;font-size:13px;">${esc(it.productName)}${it.selectedLensType ? `<div style="font-size:11px;color:#737373;">${esc(it.selectedLensType)}</div>` : ''}</td><td style="padding:8px 10px;border-bottom:1px solid #EFEFEF;font-size:13px;text-align:center;">${it.quantity}</td><td style="padding:8px 10px;border-bottom:1px solid #EFEFEF;font-size:13px;text-align:right;font-weight:600;">${esc(inr(it.total))}</td></tr>`).join('');
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #E5E5E5;margin:14px 0;">
<tr style="background:#F5F5F5;"><th align="left" style="padding:8px 10px;font-size:11px;text-transform:uppercase;">Item</th><th align="center" style="padding:8px 10px;font-size:11px;text-transform:uppercase;">Qty</th><th align="right" style="padding:8px 10px;font-size:11px;text-transform:uppercase;">Amount</th></tr>
${rows}
<tr><td colspan="2" align="right" style="padding:10px;font-size:13px;font-weight:800;">Total Paid</td><td align="right" style="padding:10px;font-size:14px;font-weight:900;">${esc(inr(order.total))}</td></tr>
</table>`;
}

function buildKey(event: string, scope: string, recipient: string): string {
  const h = crypto.createHash('sha1').update(recipient.trim().toLowerCase()).digest('hex').slice(0, 10);
  const s = scope.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 60) || 'global';
  return `${event}:${s}:${h}`.slice(0, 120);
}

async function sendViaResendRest(params: {
  event: string;
  role: 'customer' | 'admin';
  to: string;
  subject: string;
  html: string;
  text: string;
  scope: string;
  orderId?: string;
  transactionId?: string;
  replyTo?: string;
  allowRepeat?: boolean;
}) {
  ensureLogsLoaded();
  const recipient = String(params.to || '').trim();
  const idempotencyKey = buildKey(params.event, params.scope, recipient || 'missing');
  const now = new Date().toISOString();

  if (!isValidEmail(recipient)) {
    memoryLogs.set(idempotencyKey, {
      idempotencyKey, event: params.event, role: params.role, orderId: params.orderId,
      transactionId: params.transactionId, recipient: recipient || 'missing', subject: params.subject,
      status: 'skipped', attempts: 0, error: 'Recipient email is missing or invalid', createdAt: now, updatedAt: now,
    });
    saveLogs();
    return { success: false, skipped: true, idempotencyKey, error: 'Invalid recipient email' };
  }

  const existing = memoryLogs.get(idempotencyKey);
  if (!params.allowRepeat && existing?.status === 'sent') {
    return { success: true, skipped: true, duplicate: true, idempotencyKey };
  }

  const env = getEnvConfig();
  if (!env.configured) {
    memoryLogs.set(idempotencyKey, {
      idempotencyKey, event: params.event, role: params.role, orderId: params.orderId,
      transactionId: params.transactionId, recipient, subject: params.subject,
      status: 'skipped', attempts: 0, error: 'RESEND_API_KEY is not configured', createdAt: now, updatedAt: now,
    });
    saveLogs();
    return { success: false, skipped: true, idempotencyKey, error: 'RESEND_API_KEY is not configured' };
  }

  let fromToUse = env.fromEmail;
  let lastError = 'Unknown error';
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    memoryLogs.set(idempotencyKey, {
      idempotencyKey, event: params.event, role: params.role, orderId: params.orderId,
      transactionId: params.transactionId, recipient, subject: params.subject,
      status: 'sending', attempts: attempt, createdAt: existing?.createdAt || now, updatedAt: new Date().toISOString(),
    });

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          from: fromToUse,
          to: [recipient],
          subject: params.subject,
          html: params.html,
          text: params.text,
          reply_to: params.replyTo || BRAND.supportEmail,
        }),
      });

      const data = await response.json().catch(() => ({} as any));
      if (response.ok) {
        memoryLogs.set(idempotencyKey, {
          ...memoryLogs.get(idempotencyKey)!,
          status: 'sent',
          attempts: attempt,
          resendMessageId: data?.id,
          error: undefined,
          updatedAt: new Date().toISOString(),
        });
        saveLogs();
        return { success: true, idempotencyKey, resendMessageId: data?.id, attempts: attempt, fromUsed: fromToUse };
      }

      lastError = data?.message || `Resend HTTP ${response.status}`;
      // Auto-retry once with verified subdomain sender if root domain isn't verified in Resend
      if (
        response.status === 403 &&
        fromToUse !== BRAND.verifiedFallbackFrom &&
        String(lastError).toLowerCase().includes('not verified')
      ) {
        fromToUse = BRAND.verifiedFallbackFrom;
        continue;
      }

      if (attempt < maxAttempts && (response.status === 429 || response.status >= 500)) {
        await new Promise((r) => setTimeout(r, 250 * Math.pow(2, attempt - 1)));
        continue;
      }
      break;
    } catch (err: any) {
      lastError = err?.message || String(err);
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 250 * Math.pow(2, attempt - 1)));
        continue;
      }
      break;
    }
  }

  memoryLogs.set(idempotencyKey, {
    ...memoryLogs.get(idempotencyKey)!,
    status: 'failed',
    attempts: maxAttempts,
    error: lastError,
    updatedAt: new Date().toISOString(),
  });
  saveLogs();
  return { success: false, idempotencyKey, attempts: maxAttempts, error: lastError };
}

async function sendAdminAlert(event: string, subject: string, heading: string, summary: string, rows: Array<{ label: string; value?: string; mono?: boolean }>, scope: string, replyTo?: string, orderId?: string) {
  const env = getEnvConfig();
  if (env.adminEmails.length === 0) return [];
  const html = renderLayout({
    badge: event.replace(/^admin_/, '').replace(/_/g, ' '),
    badgeColor: event.includes('fail') || event.includes('issue') ? 'red' : 'amber',
    heading,
    subheading: summary,
    isAdmin: true,
    bodyHtml: renderMeta(rows),
    ctaLabel: 'Open Admin Dashboard',
    ctaUrl: BRAND.adminDashboardUrl,
  });
  const text = `[ADMIN] ${heading}\n${summary}\n\n${rows.filter((r) => r.value).map((r) => `${r.label}: ${r.value}`).join('\n')}`;
  const out = [];
  for (const admin of env.adminEmails) {
    out.push(await sendViaResendRest({ event, role: 'admin', to: admin, subject: `[ADMIN] ${subject}`, html, text, scope, replyTo, orderId }));
  }
  return out;
}

async function fetchOrderFromFirestore(orderId: string): Promise<OrderSnapshot | null> {
  const cleanId = String(orderId || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '');
  if (cleanId.length < 3) return null;
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${BRAND.firestoreProjectId}/databases/${BRAND.firestoreDatabaseId}/documents/orders/${encodeURIComponent(cleanId)}`;
    const r = await fetch(url);
    if (!r.ok) return null;
    const data = (await r.json()) as { fields?: Record<string, any> };
    const f = data?.fields;
    if (!f) return null;
    const str = (x: any) => (typeof x?.stringValue === 'string' ? x.stringValue : '');
    const num = (x: any) => Number(x?.integerValue ?? x?.doubleValue ?? 0) || 0;
    const total = num(f.total);
    const items = Array.isArray(f.items?.arrayValue?.values)
      ? f.items.arrayValue.values.map((v: any) => {
          const m = v?.mapValue?.fields || {};
          const q = Math.max(1, num(m.qty || m.quantity));
          const p = num(m.price);
          return { productName: str(m.name || m.productName) || 'Specslook Eyewear', quantity: q, price: p, total: p * q, selectedLensType: str(m.lensType) || undefined };
        })
      : [{ productName: 'Specslook Luxury Eyewear', quantity: 1, price: total, total }];
    return {
      id: cleanId,
      orderNumber: str(f.txnid) || cleanId,
      createdAt: f.createdAt?.timestampValue || new Date().toISOString(),
      customerName: str(f.custName) || 'Valued Customer',
      customerEmail: str(f.custEmail),
      customerPhone: str(f.custPhone) || undefined,
      shippingAddress: str(f.address) || undefined,
      city: str(f.city) || undefined,
      items,
      subtotal: items.reduce((s: number, i: any) => s + i.total, 0) || total,
      discount: 0,
      shippingFee: 0,
      total,
      paymentStatus: str(f.payStatus) === 'paid' ? 'Paid' : str(f.payStatus) === 'failed' ? 'Failed' : 'Pending',
      orderStatus: str(f.status) || 'processing',
      transactionId: str(f.txnid) || cleanId,
      courierName: str(f.courier) || undefined,
      trackingNumber: str(f.tracking) || undefined,
      trackingUrl: trackingUrlFor(str(f.courier), str(f.tracking)),
    };
  } catch {
    return null;
  }
}

function sendJson(res: any, statusCode: number, data: any) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Admin-Email-Secret');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.end(JSON.stringify(data));
}

async function parseBody(req: any): Promise<any> {
  if (req.body) {
    if (typeof req.body === 'string') {
      try { return JSON.parse(req.body); } catch { return {}; }
    }
    if (Buffer.isBuffer(req.body)) {
      try { return JSON.parse(req.body.toString('utf-8')); } catch { return {}; }
    }
    if (typeof req.body === 'object') return req.body;
  }
  if (req.readableEnded || req.complete) return {};
  return new Promise((resolve) => {
    let raw = '';
    const timer = setTimeout(() => resolve({}), 2000);
    req.on('data', (c: any) => { raw += c; });
    req.on('end', () => { clearTimeout(timer); try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); } });
    req.on('error', () => { clearTimeout(timer); resolve({}); });
  });
}

function extractToken(req: any): string | null {
  const auth = String(req.headers?.authorization || '');
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim() || null;
  const cookie = String(req.headers?.cookie || '');
  const m = cookie.match(/(?:^|;\s*)specslook_admin_session=([^;]+)/);
  return m?.[1] ? decodeURIComponent(m[1]) : null;
}

function verifySignedToken(token: string): boolean {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (!secret || !token.startsWith('sl_adm_')) return false;
  const raw = token.slice('sl_adm_'.length);
  const idx = raw.lastIndexOf('.');
  if (idx <= 0) return false;
  const payloadB64 = raw.slice(0, idx);
  const sig = raw.slice(idx + 1);
  const expected = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    return Boolean(parsed && typeof parsed.exp === 'number' && parsed.exp > Date.now() && parsed.user);
  } catch {
    return false;
  }
}

async function isAdminAuthorized(req: any): Promise<boolean> {
  const cfgSecret = (process.env.EMAIL_WEBHOOK_SECRET || '').trim();
  const givenSecret = String(req.headers?.['x-admin-email-secret'] || '').trim();
  if (cfgSecret && givenSecret) {
    const a = Buffer.from(cfgSecret);
    const b = Buffer.from(givenSecret);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
  }
  const token = extractToken(req);
  if (!token) return false;
  if (verifySignedToken(token)) return true;
  if (token.startsWith('sl_adm_') || token.length < 50) return false;
  try {
    const apiKey = (process.env.VITE_FIREBASE_API_KEY || PUBLIC_FIREBASE_API_KEY).trim();
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { users?: Array<{ email?: string }> };
    const email = data?.users?.[0]?.email?.trim().toLowerCase();
    return Boolean(email && getAllowedAdminEmails().has(email));
  } catch {
    return false;
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Admin-Email-Secret');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  if (req.method === 'GET') {
    if (!(await isAdminAuthorized(req))) {
      return sendJson(res, 401, { error: 'Unauthorized: Valid admin authentication required.' });
    }
    ensureLogsLoaded();
    const env = getEnvConfig();
    const logs = Array.from(memoryLogs.values())
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 50);
    return sendJson(res, 200, {
      mode: 'standalone_resend_rest',
      configured: env.configured,
      fromEmail: env.fromEmail,
      verifiedDomain: 'send.specslook.com',
      adminRecipientsConfigured: env.adminEmails.length,
      logs,
    });
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const body = await parseBody(req);
  const action = String(body?.action || '').trim().toLowerCase();

  // PUBLIC: Contact Us Support Inquiry (rate-limited, validated, accepts short messages like "Hi")
  if (action === 'support_inquiry') {
    const ip = String(req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
    const now = Date.now();
    const bucket = supportRateWindow.get(ip);
    if (!bucket || bucket.resetAt <= now) {
      supportRateWindow.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    } else if (bucket.count >= 5) {
      return sendJson(res, 429, { error: 'Too many requests. Please wait a few minutes and try again.' });
    } else {
      bucket.count += 1;
    }

    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().slice(0, 200);
    const phone = String(body.phone || '').trim().slice(0, 30);
    const topic = String(body.topic || 'General Inquiry').trim().slice(0, 120);
    const message = String(body.message || '').trim().slice(0, 4000);

    if (!name || name.length < 2) return sendJson(res, 400, { error: 'Please enter your full name.' });
    if (!isValidEmail(email)) return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    if (!message) return sendJson(res, 400, { error: 'Please include a message about your inquiry.' });

    const refId = `SLQ-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    const custHtml = renderLayout({
      badge: 'Support Ticket Received',
      badgeColor: 'green',
      heading: 'We Have Received Your Message',
      subheading: `Thank you for contacting Specslook, ${name.split(/\s+/)[0]}. Our eyewear concierge is reviewing your request.`,
      bodyHtml: `${renderMeta([{ label: 'Reference ID', value: refId, mono: true }, { label: 'Topic', value: topic }, { label: 'Your Email', value: email }])}<div style="padding:14px;background:#FAFAFA;border-left:3px solid #0A0A0A;font-size:13px;white-space:pre-line;">${esc(message)}</div>`,
      ctaLabel: 'Chat on WhatsApp',
      ctaUrl: BRAND.supportWhatsAppUrl,
    });
    const custRes = await sendViaResendRest({
      event: 'support_acknowledgement',
      role: 'customer',
      to: email,
      subject: `We Received Your Inquiry (${refId}) | Specslook`,
      html: custHtml,
      text: `Hi ${name},\n\nWe received your inquiry (${refId}) regarding "${topic}":\n${message}\n\nOur team will respond shortly.\nSpecslook Support`,
      scope: refId,
    });
    await sendAdminAlert(
      'admin_support_inquiry',
      `Support Inquiry (${refId}): ${topic}`,
      `Customer Inquiry: ${topic}`,
      `Submitted via Contact Us by ${name}.`,
      [
        { label: 'Reference ID', value: refId, mono: true },
        { label: 'Name', value: name },
        { label: 'Email', value: email },
        { label: 'Phone', value: phone || 'Not provided' },
        { label: 'Message', value: message },
      ],
      refId,
      email
    );

    return sendJson(res, 200, { success: true, referenceId: refId, customerEmailSent: custRes.success });
  }

  // PUBLIC: Specslook Privé / VIP Newsletter Welcome Email (rate-limited, validated)
  if (action === 'prive_signup') {
    const ip = String(req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
    const now = Date.now();
    const bucket = supportRateWindow.get(`prive:${ip}`);
    if (!bucket || bucket.resetAt <= now) {
      supportRateWindow.set(`prive:${ip}`, { count: 1, resetAt: now + 10 * 60 * 1000 });
    } else if (bucket.count >= 5) {
      return sendJson(res, 429, { error: 'Too many requests. Please wait a few minutes and try again.' });
    } else {
      bucket.count += 1;
    }

    const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
    if (!isValidEmail(email)) {
      return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    }

    const refId = `PRIVE-${crypto.createHash('sha256').update(email).digest('hex').slice(0, 8).toUpperCase()}`;
    const memberHtml = renderLayout({
      badge: 'Specslook Privé Welcome',
      badgeColor: 'amber',
      heading: 'Welcome to Specslook Privé',
      subheading: 'Thank you for joining our private circle. Enjoy priority access to limited vault drops, bespoke lens launches, and an exclusive ₹500 welcome privilege.',
      bodyHtml: `${renderMeta([
        { label: 'Membership ID', value: refId, mono: true },
        { label: 'Welcome Code', value: 'WELCOME500', mono: true },
        { label: 'Privilege', value: '₹500 OFF on orders ₹2,499+' },
        { label: 'Member Email', value: email },
      ])}<p style="margin:14px 0 0;font-size:13px;color:#525252;line-height:1.6;">Apply code <strong style="color:#0A0A0A;">WELCOME500</strong> at checkout to redeem your ₹500 welcome savings. You will also receive early previews of new handcrafted frames and private seasonal offers.</p>`,
      ctaLabel: 'Explore Collection',
      ctaUrl: `${BRAND.websiteUrl}/shop/`,
    });

    const custRes = await sendViaResendRest({
      event: 'prive_welcome',
      role: 'customer',
      to: email,
      subject: 'Welcome to Specslook Privé — Your ₹500 Code: WELCOME500',
      html: memberHtml,
      text: `Welcome to Specslook Privé!\n\nMembership ID: ${refId}\nWelcome Code: WELCOME500 (₹500 OFF on orders ₹2,499+)\n\nExplore our collection: ${BRAND.websiteUrl}/shop/\n\nSpecslook Concierge: ${BRAND.supportEmail} | ${BRAND.supportPhone}`,
      scope: refId,
      allowRepeat: true,
    });

    await sendAdminAlert(
      'admin_prive_signup',
      `New Specslook Privé Member: ${email}`,
      'New Privé Member Joined',
      'A customer subscribed to Specslook Privé via the footer VIP Newsletter form.',
      [
        { label: 'Membership ID', value: refId, mono: true },
        { label: 'Member Email', value: email },
        { label: 'Welcome Code Issued', value: 'WELCOME500', mono: true },
        { label: 'Joined At', value: new Date().toISOString(), mono: true },
      ],
      refId,
      email
    );

    return sendJson(res, 200, {
      success: true,
      membershipId: refId,
      couponCode: 'WELCOME500',
      customerEmailSent: custRes.success,
    });
  }

  // PUBLIC PRODUCT PRE-BOOKING REQUEST (e.g. Sold-out restock reservation)
  if (action === 'prebook') {
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
    const now = Date.now();
    const bucket = supportRateWindow.get(`prebook:${ip}`);
    if (!bucket || bucket.resetAt <= now) {
      supportRateWindow.set(`prebook:${ip}`, { count: 1, resetAt: now + 10 * 60 * 1000 });
    } else if (bucket.count >= 5) {
      return sendJson(res, 429, { error: 'Too many requests. Please wait a few minutes and try again.' });
    } else {
      bucket.count += 1;
    }

    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
    const phoneRaw = String(body.phone || '').trim().slice(0, 30);
    const phoneDigits = phoneRaw.replace(/\D/g, '');
    const productName = String(body.productName || 'Specslook 6-in-1 Magnetic Clip-On Eyeglasses XL').trim().slice(0, 180);
    const productId = String(body.productId || 'prod-009').trim().slice(0, 60);
    const lensOption = String(body.lensOption || 'Standard Frame / Demo Lenses').trim().slice(0, 120);
    const restockLabel = String(body.restockLabel || '1/1/27 - New Year Fest').trim().slice(0, 100);
    const quantity = Math.min(5, Math.max(1, Math.floor(Number(body.quantity) || 1)));

    if (!name || name.length < 2) {
      return sendJson(res, 400, { error: 'Please enter your full name.' });
    }
    if (phoneDigits.length < 10) {
      return sendJson(res, 400, { error: 'Please enter a valid 10-digit phone or WhatsApp number.' });
    }
    if (!isValidEmail(email)) {
      return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    }

    const refId = `PB-${crypto.createHash('sha256').update(`${productId}:${email}:${phoneDigits}:${Date.now()}`).digest('hex').slice(0, 8).toUpperCase()}`;
    const customerHtml = renderLayout({
      badge: 'Pre-Booking Reserved',
      badgeColor: 'amber',
      heading: 'Your Pre-Booking Is Confirmed',
      subheading: `Hi ${name}, we have reserved your priority slot for the upcoming restock (${restockLabel}). Our optical concierge will notify you the moment stock arrives.`,
      bodyHtml: `${renderMeta([
        { label: 'Pre-Book ID', value: refId, mono: true },
        { label: 'Product', value: productName },
        { label: 'Lens Preference', value: lensOption },
        { label: 'Quantity', value: String(quantity) },
        { label: 'Expected Restock', value: restockLabel },
        { label: 'Phone / WhatsApp', value: phoneRaw },
      ])}<p style="margin:14px 0 0;font-size:13px;color:#525252;line-height:1.6;">No payment has been charged today. Pre-booked members receive priority checkout access before public restock on <strong>${esc(restockLabel)}</strong>.</p>`,
      ctaLabel: 'Explore In-Stock Eyewear',
      ctaUrl: `${BRAND.websiteUrl}/shop/`,
    });

    const custRes = await sendViaResendRest({
      event: 'prebook_confirmation',
      role: 'customer',
      to: email,
      subject: `Pre-Booking Confirmed (${refId}) — ${productName}`,
      html: customerHtml,
      text: `Your Pre-Booking Is Confirmed!\n\nPre-Book ID: ${refId}\nProduct: ${productName}\nLens Preference: ${lensOption}\nQuantity: ${quantity}\nExpected Restock: ${restockLabel}\nPhone: ${phoneRaw}\n\nWe will notify you first as soon as stock arrives. Support: ${BRAND.supportEmail} | ${BRAND.supportPhone}`,
      scope: refId,
      allowRepeat: true,
    });

    await sendAdminAlert(
      'admin_support_inquiry',
      `New Pre-Booking (${refId}): ${productName}`,
      'New Sold-Out Pre-Booking Received',
      `${name} pre-booked ${quantity}× ${productName} for the ${restockLabel} restock.`,
      [
        { label: 'Pre-Book ID', value: refId, mono: true },
        { label: 'Customer Name', value: name },
        { label: 'Email', value: email },
        { label: 'Phone / WhatsApp', value: phoneRaw },
        { label: 'Product', value: `${productName} (${productId})` },
        { label: 'Lens Preference', value: lensOption },
        { label: 'Quantity', value: String(quantity) },
        { label: 'Restock Target', value: restockLabel },
      ],
      refId,
      email
    );

    return sendJson(res, 200, {
      success: true,
      referenceId: refId,
      restockLabel,
      customerEmailSent: custRes.success,
    });
  }

  // PUBLIC RETURN / EXCHANGE REQUEST (rate-limited, validated)
  if (action === 'return_exchange_request') {
    const ip = String(req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
    const now = Date.now();
    const bucket = supportRateWindow.get(`ret:${ip}`);
    if (!bucket || bucket.resetAt <= now) {
      supportRateWindow.set(`ret:${ip}`, { count: 1, resetAt: now + 10 * 60 * 1000 });
    } else if (bucket.count >= 5) {
      return sendJson(res, 429, { error: 'Too many requests. Please wait a few minutes and try again.' });
    } else {
      bucket.count += 1;
    }

    const orderId = String(body.orderId || body.orderNumber || '').trim().slice(0, 80);
    const phoneRaw = String(body.phone || '').trim().slice(0, 30);
    const phoneDigits = phoneRaw.replace(/\D/g, '');
    const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
    const rawType = String(body.requestType || body.type || '').trim().toLowerCase();
    const requestType = rawType === 'return' || rawType === 'refund' ? 'Return' : rawType === 'exchange' ? 'Exchange' : '';
    const reason = String(body.reason || body.notes || '').trim().slice(0, 1000);

    if (!orderId || orderId.length < 3) {
      return sendJson(res, 400, { error: 'Please enter a valid Order ID.' });
    }
    if (phoneDigits.length < 10) {
      return sendJson(res, 400, { error: 'Please enter a valid 10-digit phone or WhatsApp number.' });
    }
    if (!isValidEmail(email)) {
      return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    }
    if (!requestType) {
      return sendJson(res, 400, { error: 'Please select Request Type: Return or Exchange.' });
    }

    const refId = `SLR-${crypto.createHash('sha256').update(`${orderId}:${email}:${phoneDigits}:${Date.now()}`).digest('hex').slice(0, 8).toUpperCase()}`;
    const matchedOrder = await fetchOrderFromFirestore(orderId);

    const custHtml = renderLayout({
      badge: `${requestType} Request Logged`,
      badgeColor: 'amber',
      heading: `We Have Received Your ${requestType} Request`,
      subheading: 'Your request has been logged for review by our Quality Control (QC) desk.',
      bodyHtml: `${renderMeta([
        { label: 'Reference ID', value: refId, mono: true },
        { label: 'Order ID', value: orderId, mono: true },
        { label: 'Request Type', value: requestType },
        { label: 'Phone Number', value: phoneRaw },
        { label: 'Email Address', value: email },
      ])}${reason ? `<div style="padding:14px;background:#FAFAFA;border-left:3px solid #0A0A0A;font-size:13px;white-space:pre-line;">${esc(reason)}</div>` : ''}<p style="margin:14px 0 0;font-size:12px;color:#525252;line-height:1.6;">All return and exchange requests are subject to Specslook&apos;s Return, Exchange &amp; Warranty Policy, physical QC inspection, and final team approval. For transit damage claims, keep your unedited 360&deg; unboxing video ready on WhatsApp (+91 83688 53448).</p>`,
      ctaLabel: 'View Return & Exchange Policy',
      ctaUrl: `${BRAND.websiteUrl}/return-exchange-warranty/`,
    });

    const custRes = await sendViaResendRest({
      event: 'return_exchange_acknowledgement',
      role: 'customer',
      to: email,
      subject: `${requestType} Request Received (${refId}) — Order ${orderId} | Specslook`,
      html: custHtml,
      text: `${requestType.toUpperCase()} REQUEST RECEIVED (${refId})\n\nOrder ID: ${orderId}\nRequest Type: ${requestType}\nPhone: ${phoneRaw}\nEmail: ${email}${reason ? `\nNotes: ${reason}` : ''}\n\nAll requests undergo physical QC inspection and remain subject to Specslook team approval.\nPolicy: ${BRAND.websiteUrl}/return-exchange-warranty/`,
      scope: refId,
      orderId: matchedOrder?.id || orderId,
      allowRepeat: true,
    });

    const env = getEnvConfig();
    const adminRecipients = env.adminEmails.length > 0 ? env.adminEmails : DEFAULT_ADMIN_EMAILS;
    const adminRows: Array<{ label: string; value?: string; mono?: boolean }> = [
      { label: 'Reference ID', value: refId, mono: true },
      { label: 'Request Type', value: requestType.toUpperCase() },
      { label: 'Order ID Entered', value: orderId, mono: true },
      { label: 'Customer Phone', value: phoneRaw },
      { label: 'Customer Email', value: email },
      ...(reason ? [{ label: 'Customer Notes', value: reason }] : []),
      ...(matchedOrder
        ? [
            { label: 'Matched Order #', value: matchedOrder.orderNumber || matchedOrder.id, mono: true },
            { label: 'Matched Customer', value: matchedOrder.customerName || 'N/A' },
            { label: 'Order Value', value: inr(matchedOrder.total) },
            { label: 'Order Status', value: `${matchedOrder.orderStatus} / ${matchedOrder.paymentStatus}` },
          ]
        : [{ label: 'Firestore Lookup', value: 'Not matched — verify manually' }]),
    ];
    const adminHtml = renderLayout({
      badge: `${requestType} Request`,
      badgeColor: 'amber',
      heading: `Customer ${requestType} Request: ${orderId}`,
      subheading: 'Submitted via specslook.com Return & Exchange form.',
      isAdmin: true,
      bodyHtml: renderMeta(adminRows),
      ctaLabel: 'Open Admin Dashboard',
      ctaUrl: BRAND.adminDashboardUrl,
    });
    const adminText = `[${requestType.toUpperCase()}] Request ${refId} — Order ${orderId}\n${adminRows.map((r) => `${r.label}: ${r.value}`).join('\n')}`;
    const adminResults = await Promise.all(
      adminRecipients.map((admin) =>
        sendViaResendRest({
          event: 'admin_return_exchange_request',
          role: 'admin',
          to: admin,
          subject: `[ADMIN] ${requestType.toUpperCase()} Request (${refId}) — Order ${orderId}`,
          html: adminHtml,
          text: adminText,
          scope: `${refId}-${admin}`,
          orderId: matchedOrder?.id || orderId,
          replyTo: email,
          allowRepeat: true,
        })
      )
    );

    return sendJson(res, 200, {
      success: true,
      referenceId: refId,
      orderId,
      requestType,
      customerEmailSent: custRes.success,
      adminEmailSent: adminResults.some((r) => r.success),
    });
  }

  // PROTECTED ADMIN ACTIONS
  if (!(await isAdminAuthorized(req))) {
    return sendJson(res, 401, { error: 'Unauthorized: Admin authentication required.' });
  }

  if (action === 'test_email') {
    const env = getEnvConfig();
    const to = String(body.to || env.adminEmails[0] || '').trim();
    if (!isValidEmail(to)) return sendJson(res, 400, { error: 'Provide a valid recipient email or configure ADMIN_NOTIFICATION_EMAIL.' });
    const result = await sendViaResendRest({
      event: 'admin_test_email',
      role: 'admin',
      to,
      subject: '[ADMIN] Specslook Standalone Mail Delivery Test',
      html: renderLayout({
        badge: 'System Test',
        badgeColor: 'green',
        heading: 'Standalone Mail Delivery Active',
        subheading: 'Your Resend standalone mail endpoint is properly connected and delivering emails.',
        isAdmin: true,
        bodyHtml: renderMeta([{ label: 'Sender', value: env.fromEmail }, { label: 'Recipient', value: to }, { label: 'Timestamp', value: new Date().toISOString(), mono: true }]),
      }),
      text: `Specslook standalone mail delivery verified at ${new Date().toISOString()}.`,
      scope: `test-${Date.now()}`,
      allowRepeat: true,
    });
    return sendJson(res, result.success ? 200 : 502, result);
  }

  const orderId = String(body.orderId || body.id || body.txnid || '').trim();
  const order = (orderId ? await fetchOrderFromFirestore(orderId) : null) || (body.order ? body.order as OrderSnapshot : null);
  if (!order) return sendJson(res, 404, { error: 'Order not found.' });

  if (action === 'order_event') {
    const status = String(body.status || order.orderStatus || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    const prev = String(body.previousStatus || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (prev && prev === status && status !== 'shipped') return sendJson(res, 200, { success: true, skipped: true, reason: 'Unchanged status' });
    const courier = body.courier || order.courierName || 'Express Courier';
    const tracking = body.tracking || order.trackingNumber || '';
    const tUrl = trackingUrlFor(courier, tracking, body.trackingUrl || order.trackingUrl) || BRAND.trackingUrl;
    const ref = order.orderNumber || order.id;

    const labels: Record<string, { badge: string; heading: string; sub: string; color: 'green' | 'amber' | 'red' | 'neutral'; subject: string }> = {
      processing: { badge: 'In Processing', heading: 'Your Order Is Being Crafted', sub: `Our optical lab has started processing order ${ref}.`, color: 'neutral', subject: `Your Order ${ref} Is Being Processed | Specslook` },
      lens_fitting: { badge: 'In Processing', heading: 'Your Order Is Being Crafted', sub: `Custom lenses are being fitted for order ${ref}.`, color: 'neutral', subject: `Your Order ${ref} Is Being Processed | Specslook` },
      packed: { badge: 'Packed & Ready', heading: 'Your Order Is Packed', sub: `Order ${ref} passed inspection and is packed for dispatch.`, color: 'neutral', subject: `Order ${ref} Is Packed & Ready | Specslook` },
      shipped: { badge: 'Shipped', heading: 'Your Eyewear Is On the Way', sub: `Order ${ref} shipped via ${courier}${tracking ? ` (AWB: ${tracking})` : ''}.`, color: 'green', subject: `Shipped: Order ${ref} via ${courier} | Specslook` },
      out_for_delivery: { badge: 'Out for Delivery', heading: 'Arriving Today', sub: `Your prepaid order ${ref} is out for delivery with ${courier}.`, color: 'green', subject: `Out for Delivery: Order ${ref} | Specslook` },
      delivered: { badge: 'Delivered', heading: 'Your Order Has Been Delivered', sub: `We hope you love your new Specslook eyewear from order ${ref}.`, color: 'green', subject: `Delivered: Order ${ref} | Specslook` },
      delayed: { badge: 'Delivery Delay', heading: 'Update on Your Delivery Timeline', sub: body.reason || `Order ${ref} is slightly delayed in transit.`, color: 'amber', subject: `Delivery Update: Order ${ref} | Specslook` },
      on_hold: { badge: 'Order On Hold', heading: 'Your Order Is Temporarily On Hold', sub: body.reason || `We need to confirm a detail before crafting order ${ref}.`, color: 'amber', subject: `Order ${ref} Is On Hold | Specslook` },
      cancelled: { badge: 'Order Cancelled', heading: 'Your Order Has Been Cancelled', sub: body.reason || `Order ${ref} has been cancelled.`, color: 'red', subject: `Order Cancelled: ${ref} | Specslook` },
    };
    const meta = labels[status];
    if (!meta) return sendJson(res, 400, { error: `Unsupported order status "${status}".` });

    const html = renderLayout({
      badge: meta.badge, badgeColor: meta.color, heading: meta.heading, subheading: meta.sub,
      bodyHtml: `${renderMeta([{ label: 'Order Number', value: ref, mono: true }, { label: 'Status', value: meta.badge }, ...(status === 'shipped' ? [{ label: 'Courier', value: courier }, { label: 'Tracking #', value: tracking, mono: true }] : [])])}${renderItems(order)}`,
      ctaLabel: status === 'shipped' ? 'Track Live Shipment' : 'Track Your Order', ctaUrl: tUrl,
    });
    const custRes = await sendViaResendRest({
      event: `order_${status}`, role: 'customer', to: order.customerEmail,
      subject: meta.subject, html, text: `${meta.heading} — ${ref}\n${meta.sub}\nTrack: ${tUrl}`,
      scope: status === 'shipped' && tracking ? `${order.id}-${tracking}` : order.id, orderId: order.id,
    });
    return sendJson(res, 200, { success: true, result: custRes });
  }

  if (action === 'refund_event') {
    const rType = String(body.type || '').trim().toLowerCase();
    if (!['initiated', 'processed', 'failed', 'partial', 'delay'].includes(rType)) {
      return sendJson(res, 400, { error: 'Invalid refund type.' });
    }
    const amount = Number(body.refundAmount ?? order.total);
    const ref = order.orderNumber || order.id;
    const html = renderLayout({
      badge: `Refund ${rType}`,
      badgeColor: rType === 'processed' ? 'green' : rType === 'failed' ? 'red' : 'amber',
      heading: `Refund ${rType.charAt(0).toUpperCase() + rType.slice(1)}`,
      subheading: body.reason || `Refund update (${inr(amount)}) for your prepaid PayU order ${ref}.`,
      bodyHtml: renderMeta([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Refund Amount', value: inr(amount) },
        ...(body.refundReference ? [{ label: 'Refund Ref', value: String(body.refundReference), mono: true }] : []),
        ...(body.remainingAmount !== undefined ? [{ label: 'Remaining Amount', value: inr(Number(body.remainingAmount)) }] : []),
      ]),
    });
    const custRes = await sendViaResendRest({
      event: `refund_${rType}`, role: 'customer', to: order.customerEmail,
      subject: `Refund ${rType.charAt(0).toUpperCase() + rType.slice(1)} (${inr(amount)}) — ${ref} | Specslook`,
      html, text: `Refund ${rType} for ${ref}: ${inr(amount)}.`,
      scope: `${order.id}-${body.refundReference || amount}`, orderId: order.id,
    });
    await sendAdminAlert(`admin_refund_${rType}`, `Refund ${rType}: ${ref}`, `Refund ${rType}`, body.reason || `Amount: ${inr(amount)}`, [
      { label: 'Order ID', value: ref, mono: true },
      { label: 'Amount', value: inr(amount) },
      { label: 'Customer', value: order.customerEmail },
    ], `${order.id}-${body.refundReference || amount}`, undefined, order.id);
    return sendJson(res, 200, { success: true, result: custRes });
  }

  return sendJson(res, 400, { error: `Unsupported action "${action}".` });
}
