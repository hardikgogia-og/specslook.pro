import crypto from 'crypto';
import { getEmailEnvConfig, isValidEmailAddress } from './_email/config';
import { listEmailLogs } from './_email/logger';
import {
  fetchOrderFromFirestore,
  notifyCancellationRequest,
  notifyOrderStatusChange,
  notifyOrderUpdate,
  notifyProductReviewRequest,
  notifyRefundEvent,
  notifySupportInquiry,
  orderToEmailSnapshot,
  sendEmailWithReliability,
} from './_email/service';
import { buildAdminSystemAlertTemplate } from './_email/templates';
import type { EmailOrderSnapshot } from './_email/types';

// Basic in-memory per-IP rate limiter for public support inquiry endpoint
const supportRateWindow = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

const DEFAULT_ADMIN_EMAILS = [
  'hardikgogia175@gmail.com',
  'honeygogia@specslook.com',
  'honey@specslook.com',
];

const PUBLIC_FIREBASE_API_KEY = 'AIzaSyCTEDJ24U1fXvBdVrMq7PFFU2LNRBEHF_w';

function getAllowedAdminEmails(): Set<string> {
  const fromEnv = (process.env.ADMIN_ALLOWED_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ADMIN_EMAILS, ...fromEnv]);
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
      try {
        const trimmed = req.body.trim();
        if (trimmed.startsWith('{') || trimmed.startsWith('[')) return JSON.parse(trimmed);
      } catch {
        return {};
      }
    }
    if (Buffer.isBuffer(req.body)) {
      try {
        return JSON.parse(req.body.toString('utf-8').trim());
      } catch {
        return {};
      }
    }
    if (typeof req.body === 'object' && req.body !== null) return req.body;
  }

  if (req.readableEnded || req.complete) return {};

  return new Promise((resolve) => {
    let raw = '';
    const timer = setTimeout(() => resolve({}), 2000);
    req.on('data', (chunk: any) => { raw += chunk; });
    req.on('end', () => {
      clearTimeout(timer);
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); }
    });
    req.on('error', () => {
      clearTimeout(timer);
      resolve({});
    });
  });
}

function getClientIp(req: any): string {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return String(req.socket?.remoteAddress || 'unknown');
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const current = supportRateWindow.get(ip);
  if (!current || current.resetAt <= now) {
    supportRateWindow.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (current.count >= RATE_LIMIT_MAX) {
    return false;
  }
  current.count += 1;
  return true;
}

function extractBearerToken(req: any): string | null {
  const authHeader = String(req.headers?.authorization || '');
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookieHeader = String(req.headers?.cookie || '');
  const match = cookieHeader.match(/(?:^|;\s*)specslook_admin_session=([^;]+)/);
  if (match?.[1]) {
    return decodeURIComponent(match[1]);
  }
  return null;
}

function verifySignedAdminToken(token: string): boolean {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (!secret || !token.startsWith('sl_adm_')) return false;
  const raw = token.slice('sl_adm_'.length);
  const dotIdx = raw.lastIndexOf('.');
  if (dotIdx <= 0) return false;
  const payloadB64 = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  if (!payloadB64 || !sig) return false;

  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    return Boolean(parsed && typeof parsed.exp === 'number' && parsed.exp > Date.now() && parsed.user);
  } catch {
    return false;
  }
}

async function verifyFirebaseAdminIdToken(idToken: string): Promise<boolean> {
  if (!idToken || idToken.startsWith('sl_adm_') || idToken.length < 50) return false;
  try {
    const apiKey = (process.env.VITE_FIREBASE_API_KEY || PUBLIC_FIREBASE_API_KEY).trim();
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return false;
    const data = (await res.json()) as { users?: Array<{ email?: string; emailVerified?: boolean }> };
    const user = data?.users?.[0];
    if (!user?.email) return false;
    return getAllowedAdminEmails().has(user.email.trim().toLowerCase());
  } catch {
    return false;
  }
}

async function isAuthorizedAdminRequest(req: any): Promise<boolean> {
  // 1. Optional dedicated server-to-server webhook secret
  const configuredSecret = (process.env.EMAIL_WEBHOOK_SECRET || '').trim();
  const providedSecret = String(req.headers?.['x-admin-email-secret'] || '').trim();
  if (configuredSecret && providedSecret) {
    const a = Buffer.from(configuredSecret);
    const b = Buffer.from(providedSecret);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
  }

  // 2. Bearer / cookie token (must be cryptographically signed OR verified Firebase Admin ID token)
  const token = extractBearerToken(req);
  if (!token) return false;
  if (verifySignedAdminToken(token)) return true;
  return verifyFirebaseAdminIdToken(token);
}

async function resolveOrderSnapshot(body: any): Promise<EmailOrderSnapshot | null> {
  const orderId = String(body.orderId || body.id || body.txnid || '').trim();
  if (orderId) {
    const fromFs = await fetchOrderFromFirestore(orderId);
    if (fromFs) {
      return {
        ...fromFs,
        courierName: body.courier || body.courierName || fromFs.courierName,
        trackingNumber: body.tracking || body.trackingNumber || fromFs.trackingNumber,
        trackingUrl: body.trackingUrl || fromFs.trackingUrl,
        estimatedDeliveryDate: body.estimatedDeliveryDate || fromFs.estimatedDeliveryDate,
      };
    }
  }
  if (body.order && typeof body.order === 'object') {
    return orderToEmailSnapshot(body.order);
  }
  return null;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Admin-Email-Secret');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  // GET: Admin email status & notification logs (never exposes API keys)
  if (req.method === 'GET') {
    const authorized = await isAuthorizedAdminRequest(req);
    if (!authorized) {
      return sendJson(res, 401, { error: 'Unauthorized: Valid admin authentication required.' });
    }

    const env = getEmailEnvConfig();
    const urlObj = new URL(req.url || '/api/email', 'https://www.specslook.com');
    const logs = listEmailLogs({
      orderId: urlObj.searchParams.get('orderId') || undefined,
      event: urlObj.searchParams.get('event') || undefined,
      status: urlObj.searchParams.get('status') || undefined,
      limit: Number(urlObj.searchParams.get('limit') || 50),
    });

    return sendJson(res, 200, {
      configured: env.isConfigured,
      fromEmail: env.fromEmail,
      adminRecipientsConfigured: env.adminEmails.length,
      logs,
    });
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const body = await parseBody(req);
  const action = String(body?.action || '').trim().toLowerCase();

  // PUBLIC ENDPOINT: Customer support inquiry (rate limited + strictly validated)
  if (action === 'support_inquiry') {
    const ip = getClientIp(req);
    if (!checkRateLimit(ip)) {
      return sendJson(res, 429, { error: 'Too many requests. Please wait a few minutes and try again.' });
    }

    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().slice(0, 200);
    const phone = String(body.phone || '').trim().slice(0, 30);
    const topic = String(body.topic || 'General Inquiry').trim().slice(0, 120);
    const message = String(body.message || '').trim().slice(0, 4000);

    if (!name || name.length < 2) {
      return sendJson(res, 400, { error: 'Please enter your full name.' });
    }
    if (!isValidEmailAddress(email)) {
      return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    }
    if (!message) {
      return sendJson(res, 400, { error: 'Please include a message about your inquiry.' });
    }

    const result = await notifySupportInquiry({ name, email, phone: phone || undefined, topic, message });
    return sendJson(res, 200, {
      success: true,
      referenceId: result.referenceId,
      customerEmailSent: result.customer.success,
    });
  }

  // PROTECTED ADMIN ENDPOINTS
  const authorized = await isAuthorizedAdminRequest(req);
  if (!authorized) {
    return sendJson(res, 401, { error: 'Unauthorized: Admin authentication required for transactional email triggers.' });
  }

  try {
    if (action === 'test_email') {
      const env = getEmailEnvConfig();
      const target = String(body.to || env.adminEmails[0] || '').trim();
      if (!isValidEmailAddress(target)) {
        return sendJson(res, 400, { error: 'Provide a valid recipient email address or set ADMIN_NOTIFICATION_EMAIL.' });
      }
      const template = buildAdminSystemAlertTemplate({
        badgeText: 'System Test',
        heading: 'Resend Integration Verified',
        summary: 'This is a safe test email confirming that Specslook transactional email automation is properly connected.',
        subject: 'Specslook Resend Email Test',
        rows: [
          { label: 'Sender Identity', value: env.fromEmail },
          { label: 'Recipient', value: target },
          { label: 'Timestamp', value: new Date().toISOString(), mono: true },
        ],
      });
      const result = await sendEmailWithReliability({
        event: 'admin_payment_success',
        role: 'admin',
        recipient: target,
        template,
        scope: `test-${Date.now()}`,
        allowRetryAfterPreviousSuccess: true,
        suppressFailureAlert: true,
      });
      return sendJson(res, result.success ? 200 : 502, result);
    }

    const order = await resolveOrderSnapshot(body);
    if (!order) {
      return sendJson(res, 404, { error: 'Order not found. Provide a valid orderId or order snapshot.' });
    }

    if (action === 'order_event') {
      const status = String(body.status || order.orderStatus || '').trim();
      const result = await notifyOrderStatusChange({
        order,
        newStatus: status,
        previousStatus: body.previousStatus ? String(body.previousStatus) : undefined,
        note: body.note ? String(body.note).slice(0, 500) : undefined,
        reason: body.reason ? String(body.reason).slice(0, 500) : undefined,
      });
      return sendJson(res, 200, { success: true, result });
    }

    if (action === 'cancellation_request') {
      const result = await notifyCancellationRequest(
        order,
        body.reason ? String(body.reason).slice(0, 500) : undefined
      );
      return sendJson(res, 200, { success: true, result });
    }

    if (action === 'refund_event') {
      const refundType = String(body.type || '').trim().toLowerCase();
      if (!['initiated', 'processed', 'failed', 'partial', 'delay'].includes(refundType)) {
        return sendJson(res, 400, { error: 'Refund type must be initiated, processed, failed, partial, or delay.' });
      }
      const result = await notifyRefundEvent({
        order,
        type: refundType as 'initiated' | 'processed' | 'failed' | 'partial' | 'delay',
        refund: {
          refundAmount: body.refundAmount !== undefined ? Number(body.refundAmount) : undefined,
          remainingAmount: body.remainingAmount !== undefined ? Number(body.remainingAmount) : undefined,
          refundReference: body.refundReference ? String(body.refundReference).slice(0, 120) : undefined,
          reason: body.reason ? String(body.reason).slice(0, 500) : undefined,
          expectedTimeline: body.expectedTimeline ? String(body.expectedTimeline).slice(0, 160) : undefined,
        },
      });
      return sendJson(res, 200, { success: true, result });
    }

    if (action === 'order_update') {
      const title = String(body.title || 'Update on Your Order').trim().slice(0, 160);
      const message = String(body.message || '').trim().slice(0, 2000);
      if (!message) {
        return sendJson(res, 400, { error: 'Message is required for order_update.' });
      }
      const result = await notifyOrderUpdate(order, title, message);
      return sendJson(res, 200, { success: true, result });
    }

    if (action === 'review_request') {
      const result = await notifyProductReviewRequest(order);
      return sendJson(res, 200, { success: true, result });
    }

    return sendJson(res, 400, { error: `Unsupported action "${action}".` });
  } catch (err: any) {
    console.error('[api/email] Error:', err);
    return sendJson(res, 500, { error: 'Internal email service error' });
  }
}
