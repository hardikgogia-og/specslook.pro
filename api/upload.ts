import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const DEFAULT_ALLOWED_ADMIN_EMAILS = [
  'hardikgogia175@gmail.com',
  'honeygogia@specslook.com',
  'honey@specslook.com',
];

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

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
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Firebase-Id-Token, x-github-token, x-github-repo'
  );
}

function sendJson(req: any, res: any, statusCode: number, data: any) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  applyCors(req, res);
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.end(JSON.stringify(data));
}

function verifyHmacAdminToken(token: string): boolean {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (!secret || !token || !token.startsWith('sl_adm_')) return false;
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
  if (!resp.ok) throw new Error(`Failed to fetch verification certificates (${resp.status})`);
  const certs = (await resp.json()) as Record<string, string>;
  const cc = resp.headers.get('cache-control') || '';
  const m = cc.match(/max-age=(\d+)/i);
  const ttl = m ? Math.max(60, Number(m[1])) * 1000 : 3600 * 1000;
  cachedGoogleCerts = { certs, expiresAt: now + ttl };
  return certs;
}

async function verifyFirebaseAdminToken(idToken: string): Promise<boolean> {
  const parts = String(idToken || '').trim().split('.');
  if (parts.length !== 3) return false;
  try {
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') return false;

    let certs = await fetchGoogleCerts(false);
    let pem = certs[header.kid];
    if (!pem) {
      certs = await fetchGoogleCerts(true);
      pem = certs[header.kid];
    }
    if (!pem) return false;

    const validSig = crypto.verify(
      'RSA-SHA256',
      Buffer.from(`${headerB64}.${payloadB64}`),
      pem,
      Buffer.from(sigB64, 'base64url')
    );
    if (!validSig) return false;

    const projectId = getFirebaseProjectId();
    const nowSec = Math.floor(Date.now() / 1000);
    if (!projectId || payload.aud !== projectId) return false;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return false;
    if (typeof payload.sub !== 'string' || !payload.sub) return false;
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return false;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 120) return false;
    if (payload.email_verified !== true || typeof payload.email !== 'string') return false;

    return getAllowedAdminEmails().has(payload.email.toLowerCase());
  } catch {
    return false;
  }
}

async function isAuthorizedAdmin(req: any): Promise<boolean> {
  const authHeader = String(req?.headers?.authorization || '').trim();
  const bearerToken = /^bearer\s+/i.test(authHeader) ? authHeader.replace(/^bearer\s+/i, '').trim() : '';

  if (bearerToken && verifyHmacAdminToken(bearerToken)) return true;

  const cookieHeader = String(req?.headers?.cookie || '');
  const match = cookieHeader.match(/(?:^|;\s*)specslook_admin_session=([^;]+)/);
  if (match && match[1]) {
    let cookieToken = match[1];
    try {
      cookieToken = decodeURIComponent(match[1]);
    } catch {}
    if (verifyHmacAdminToken(cookieToken)) return true;
  }

  const fbHeader = String(req?.headers?.['x-firebase-id-token'] || '').trim();
  if (fbHeader && (await verifyFirebaseAdminToken(fbHeader))) return true;
  if (bearerToken && !bearerToken.startsWith('sl_adm_') && (await verifyFirebaseAdminToken(bearerToken))) {
    return true;
  }

  return false;
}

async function parseBody(req: any): Promise<any> {
  if (req.body) {
    if (typeof req.body === 'string') {
      try {
        return JSON.parse(req.body);
      } catch {
        return {};
      }
    }
    if (typeof req.body === 'object' && req.body !== null) return req.body;
  }
  if (req.readableEnded || req.complete) return {};
  return new Promise((resolve) => {
    let raw = '';
    const timer = setTimeout(() => resolve({}), 5000);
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

function parseRepo(repoStr: string): { owner: string; repo: string } | null {
  const clean = repoStr
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
  const parts = clean.split('/');
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return { owner: parts[0].trim(), repo: parts[1].trim() };
  }
  return null;
}

function extractSafeImage(rawPayload: string, rawFilename?: string): { ext: string; safeName: string; base64Body: string } {
  const trimmed = String(rawPayload || '').trim();
  if (!trimmed) throw new Error('No image payload provided.');

  let ext = 'jpg';
  let base64Body = trimmed;
  const match = trimmed.match(/^data:([A-Za-z0-9.+\-\/]+);base64,([\s\S]+)$/);
  if (match && match.length === 3) {
    const mime = match[1].toLowerCase();
    if (mime.includes('svg')) throw new Error('SVG product images are not allowed.');
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'].includes(mime)) {
      throw new Error('Unsupported image format. Use JPG, PNG, WEBP, or GIF.');
    }
    ext = mime.includes('webp') ? 'webp' : mime.includes('png') ? 'png' : mime.includes('gif') ? 'gif' : 'jpg';
    base64Body = match[2].replace(/\s+/g, '');
  } else {
    base64Body = trimmed.replace(/\s+/g, '');
  }

  const buffer = Buffer.from(base64Body, 'base64');
  if (buffer.length < 100) throw new Error('Image data is empty or corrupted.');
  if (buffer.length > MAX_IMAGE_BYTES) throw new Error('Image exceeds the 5MB upload limit.');

  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isGif = buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46;
  const isWebp = buffer.slice(0, 4).toString('ascii') === 'RIFF' && buffer.slice(8, 12).toString('ascii') === 'WEBP';
  if (!isJpeg && !isPng && !isGif && !isWebp) {
    throw new Error('Invalid image file signature. Use JPG, PNG, WEBP, or GIF.');
  }

  const baseName =
    String(rawFilename || 'product_image')
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '')
      .substring(0, 18) || 'sl_img';
  const shortTag = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 6);
  return {
    ext: isWebp ? 'webp' : isPng ? 'png' : isGif ? 'gif' : 'jpg',
    safeName: `${baseName}_${shortTag}.${isWebp ? 'webp' : isPng ? 'png' : isGif ? 'gif' : 'jpg'}`,
    base64Body: buffer.toString('base64'),
  };
}

export default async function handler(req: any, res: any) {
  applyCors(req, res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  if (req.method !== 'POST') {
    return sendJson(req, res, 405, { error: 'Method not allowed' });
  }

  const authorized = await isAuthorizedAdmin(req);
  if (!authorized) {
    return sendJson(req, res, 401, {
      error: 'Admin session expired or invalid. Please sign in with an authorized account.',
    });
  }

  const body = await parseBody(req);
  const { imageBase64, filename } = body || {};
  if (!imageBase64) {
    return sendJson(req, res, 400, { error: 'No image payload provided.' });
  }

  let safeImage: { ext: string; safeName: string; base64Body: string };
  try {
    safeImage = extractSafeImage(imageBase64, filename);
  } catch (err: any) {
    return sendJson(req, res, 400, { error: err?.message || 'Invalid image payload.' });
  }

  const gitToken = String(req?.headers?.['x-github-token'] || process.env.GITHUB_TOKEN || '')
    .replace(/^(bearer|token)\s+/i, '')
    .trim();
  const gitRepo = String(req?.headers?.['x-github-repo'] || process.env.GITHUB_REPO || '').trim();
  const parsedRepo = gitRepo ? parseRepo(gitRepo) : null;

  if (!gitToken || !parsedRepo) {
    return sendJson(req, res, 503, {
      success: false,
      code: 'GITHUB_REQUIRED',
      error: 'Permanent serverless image storage requires GitHub PAT & Repo configured in Admin Settings.',
    });
  }

  const apiUrl = `https://api.github.com/repos/${parsedRepo.owner}/${parsedRepo.repo}/contents/public/uploads/${safeImage.safeName}`;
  const ghHeaders = {
    Authorization: `Bearer ${gitToken}`,
    Accept: 'application/vnd.github.v3+json',
    'Content-Type': 'application/json',
    'User-Agent': 'Specslook-Admin-Uploader',
  };

  try {
    let existingSha: string | undefined;
    const getRes = await fetch(apiUrl, { method: 'GET', headers: ghHeaders });
    if (getRes.status === 200) {
      const existingData = await getRes.json().catch(() => ({}));
      existingSha = existingData?.sha;
    }

    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers: ghHeaders,
      body: JSON.stringify({
        message: `chore(media): Upload product image ${safeImage.safeName} via Specslook Admin`,
        content: safeImage.base64Body,
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    });

    if (!putRes.ok) {
      const errJson = await putRes.json().catch(() => ({}));
      return sendJson(req, res, putRes.status === 401 ? 502 : 500, {
        success: false,
        error: errJson?.message || `GitHub media upload failed (HTTP ${putRes.status}).`,
      });
    }

    return sendJson(req, res, 200, {
      success: true,
      url: `/uploads/${safeImage.safeName}`,
      name: safeImage.safeName,
      filename: safeImage.safeName,
      githubSynced: true,
    });
  } catch (err: any) {
    return sendJson(req, res, 500, {
      success: false,
      error: err?.message || 'Network error while storing uploaded image.',
    });
  }
}
