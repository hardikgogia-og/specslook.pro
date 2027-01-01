import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const DEFAULT_ALLOWED_ADMIN_EMAILS = [
  'hardikgogia175@gmail.com',
  'honeygogia@specslook.com',
  'honey@specslook.com',
];

function getAllowedAdminEmails(): Set<string> {
  const fromEnv = (process.env.ADMIN_ALLOWED_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ALLOWED_ADMIN_EMAILS, ...fromEnv]);
}

function getAllowedOrigin(req: any): string {
  const origin = String(req?.headers?.origin || '').trim();
  if (!origin) return '';
  if (
    /^https:\/\/(www\.)?specslook\.com$/i.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) ||
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)
  ) {
    return origin;
  }
  return '';
}

function applyCors(req: any, res: any) {
  const allowedOrigin = getAllowedOrigin(req);
  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Firebase-Id-Token');
}

function sendJson(req: any, res: any, statusCode: number, data: any) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  applyCors(req, res);
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.end(JSON.stringify(data));
}

function getSessionSecret(): string {
  return (process.env.JWT_SECRET || '').trim();
}

function timingSafeEqualsStr(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

interface AdminSessionUser {
  id: string;
  username: string;
  role: string;
  name: string;
  email: string;
}

function signAdminToken(user: AdminSessionUser): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  const payload = {
    user,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  return `sl_adm_${payloadB64}.${sig}`;
}

function verifyAdminToken(token: string): AdminSessionUser | null {
  const secret = getSessionSecret();
  if (!secret || !token || !token.startsWith('sl_adm_')) return null;
  const raw = token.slice('sl_adm_'.length);
  const dotIdx = raw.lastIndexOf('.');
  if (dotIdx <= 0) return null;
  const payloadB64 = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  if (!payloadB64 || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp <= Date.now() || !parsed.user) {
      return null;
    }
    return parsed.user as AdminSessionUser;
  } catch {
    return null;
  }
}

function extractTokenFromReq(req: any): string {
  const authHeader = String(req?.headers?.authorization || '').trim();
  if (/^bearer\s+/i.test(authHeader)) {
    return authHeader.replace(/^bearer\s+/i, '').trim();
  }
  const cookieHeader = String(req?.headers?.cookie || '');
  const match = cookieHeader.match(/(?:^|;\s*)specslook_admin_session=([^;]+)/);
  if (match && match[1]) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }
  return '';
}

function getFirebaseProjectId(): string {
  if (process.env.VITE_FIREBASE_PROJECT_ID) {
    return process.env.VITE_FIREBASE_PROJECT_ID.trim();
  }
  try {
    const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      if (parsed?.projectId) return String(parsed.projectId);
    }
  } catch {}
  return '';
}

let cachedGoogleCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function fetchGoogleCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && cachedGoogleCerts && cachedGoogleCerts.expiresAt > now) {
    return cachedGoogleCerts.certs;
  }
  const resp = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
  if (!resp.ok) {
    throw new Error(`Failed to fetch verification certificates (${resp.status})`);
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cc = resp.headers.get('cache-control') || '';
  const m = cc.match(/max-age=(\d+)/i);
  const ttl = m ? Math.max(60, Number(m[1])) * 1000 : 3600 * 1000;
  cachedGoogleCerts = { certs, expiresAt: now + ttl };
  return certs;
}

async function verifyFirebaseIdToken(idToken: string): Promise<{ uid: string; email: string; name: string }> {
  const parts = String(idToken || '').trim().split('.');
  if (parts.length !== 3) throw new Error('Malformed Firebase ID token');
  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));

  if (header.alg !== 'RS256' || typeof header.kid !== 'string') {
    throw new Error('Unsupported token algorithm');
  }

  let certs = await fetchGoogleCerts(false);
  let pem = certs[header.kid];
  if (!pem) {
    certs = await fetchGoogleCerts(true);
    pem = certs[header.kid];
  }
  if (!pem) throw new Error('Unknown signing key');

  const validSig = crypto.verify(
    'RSA-SHA256',
    Buffer.from(`${headerB64}.${payloadB64}`),
    pem,
    Buffer.from(sigB64, 'base64url')
  );
  if (!validSig) throw new Error('Invalid token signature');

  const projectId = getFirebaseProjectId();
  const nowSec = Math.floor(Date.now() / 1000);
  if (!projectId || payload.aud !== projectId) throw new Error('Token audience mismatch');
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) throw new Error('Token issuer mismatch');
  if (typeof payload.sub !== 'string' || !payload.sub) throw new Error('Token missing subject');
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) throw new Error('Token expired');
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 120) throw new Error('Invalid token issue time');
  if (payload.email_verified !== true || typeof payload.email !== 'string') {
    throw new Error('Verified Google email is required');
  }

  return {
    uid: payload.sub,
    email: payload.email.toLowerCase(),
    name: typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : payload.email.split('@')[0],
  };
}

function isCrossSiteRequest(req: any): boolean {
  const secFetchSite = String(req?.headers?.['sec-fetch-site'] || '').toLowerCase();
  if (secFetchSite === 'cross-site') return true;
  if (secFetchSite === 'same-origin' || secFetchSite === 'same-site' || secFetchSite === 'none') return false;
  const origin = String(req?.headers?.origin || '').trim();
  const host = String(req?.headers?.['x-forwarded-host'] || req?.headers?.host || '').split(',')[0].trim();
  if (!origin || !host) return false;
  try {
    return new URL(origin).host.toLowerCase() !== host.toLowerCase();
  } catch {
    return false;
  }
}

function buildCookieHeader(req: any, value: string, maxAgeSec: number): string {
  const isHttps =
    String(req?.headers?.['x-forwarded-proto'] || '').toLowerCase() === 'https' ||
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.VERCEL);
  const crossSite = isCrossSiteRequest(req);
  const parts = [`specslook_admin_session=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', `Max-Age=${maxAgeSec}`];
  if (isHttps) {
    parts.push('Secure');
    if (crossSite) {
      parts.push('SameSite=None', 'Partitioned');
    } else {
      parts.push('SameSite=Lax');
    }
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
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
    if (typeof req.body === 'object' && req.body !== null) return req.body;
  }

  if (req.readableEnded || req.complete) {
    return {};
  }

  return new Promise((resolve) => {
    let raw = '';
    const timer = setTimeout(() => resolve({}), 2000);
    req.on('data', (chunk: any) => {
      raw += chunk;
    });
    req.on('end', () => {
      clearTimeout(timer);
      try {
        resolve(raw ? JSON.parse(raw) : {});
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
  applyCors(req, res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  const urlPath = (req.url || '').split('?')[0].toLowerCase();

  // 1. LOCKOUT STATUS
  if (urlPath.includes('/lockout-status')) {
    return sendJson(req, res, 200, { locked: false, attemptsRemaining: 5 });
  }

  // 2. LOGOUT
  if (urlPath.includes('/logout')) {
    res.setHeader('Set-Cookie', buildCookieHeader(req, '', 0));
    return sendJson(req, res, 200, { success: true });
  }

  // 3. ME (STRICT SESSION VERIFICATION)
  if (urlPath.includes('/me')) {
    const token = extractTokenFromReq(req);
    const verifiedUser = verifyAdminToken(token);
    if (verifiedUser) {
      return sendJson(req, res, 200, {
        user: verifiedUser,
        token,
      });
    }
    return sendJson(req, res, 401, { error: 'Unauthenticated' });
  }

  // 4. FIREBASE GOOGLE LOGIN TOKEN EXCHANGE (CRYPTOGRAPHICALLY VERIFIED)
  if (urlPath.includes('/firebase-login')) {
    if (req.method !== 'POST') {
      return sendJson(req, res, 405, { error: 'Method not allowed' });
    }
    const body = await parseBody(req);
    const idToken = String(body?.idToken || '').trim();
    if (!idToken) {
      return sendJson(req, res, 400, { error: 'Firebase ID token is required' });
    }
    try {
      const verified = await verifyFirebaseIdToken(idToken);
      const allowed = getAllowedAdminEmails();
      if (!allowed.has(verified.email)) {
        return sendJson(req, res, 403, { error: 'This Google account is not authorized for admin access.' });
      }
      const user: AdminSessionUser = {
        id: verified.uid,
        username: verified.email.split('@')[0],
        role: 'superadmin',
        name: verified.name,
        email: verified.email,
      };
      const token = signAdminToken(user);
      if (!token) {
        return sendJson(req, res, 503, { error: 'Server session secret (JWT_SECRET) is not configured.' });
      }
      res.setHeader('Set-Cookie', buildCookieHeader(req, token, 7 * 24 * 60 * 60));
      return sendJson(req, res, 200, {
        success: true,
        token,
        user,
      });
    } catch (err: any) {
      return sendJson(req, res, 401, { error: err?.message || 'Invalid Firebase ID token' });
    }
  }

  // 5. LOGIN WITH USERNAME & PASSWORD (NO HARDCODED PASSWORD FALLBACK)
  if (req.method !== 'POST') {
    return sendJson(req, res, 405, { error: 'Method not allowed' });
  }

  const configuredPassword = (process.env.ADMIN_PASSWORD || '').trim();
  const sessionSecret = getSessionSecret();
  if (!configuredPassword || !sessionSecret) {
    return sendJson(req, res, 503, {
      success: false,
      error: 'Administrator password login is not configured on this server. Please set ADMIN_PASSWORD and JWT_SECRET environment variables, or sign in with an authorized Google account.',
    });
  }

  const { username, password } = await parseBody(req);
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanPass = String(password || '');
  const validUsername = (process.env.ADMIN_USERNAME || 'honeygogia').trim().toLowerCase();

  const userMatches = timingSafeEqualsStr(cleanUser, validUsername);
  const passMatches = cleanPass.length > 0 && timingSafeEqualsStr(cleanPass, configuredPassword);

  if (userMatches && passMatches) {
    const user: AdminSessionUser = {
      id: 'admin-01',
      username: validUsername,
      role: 'superadmin',
      name: 'Specslook Administrator',
      email: process.env.ADMIN_NOTIFICATION_EMAIL || 'info@specslook.com',
    };
    const token = signAdminToken(user);
    if (!token) {
      return sendJson(req, res, 503, { success: false, error: 'Session signing unavailable.' });
    }
    res.setHeader('Set-Cookie', buildCookieHeader(req, token, 7 * 24 * 60 * 60));
    return sendJson(req, res, 200, {
      success: true,
      token,
      user,
    });
  }

  return sendJson(req, res, 401, {
    success: false,
    error: 'Invalid administrator username or password.',
  });
}
