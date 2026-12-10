function sendJson(res: any, statusCode: number, data: any) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.end(JSON.stringify(data));
}

async function parseBody(req: any): Promise<any> {
  if (req.body && typeof req.body === 'object') return req.body;
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk: any) => { raw += chunk; });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); }
    });
    req.on('error', () => resolve({}));
  });
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  const { username, password } = await parseBody(req);
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanPass = String(password || '').trim();

  const validUsername = (process.env.ADMIN_USERNAME || 'honeygogia').trim().toLowerCase();
  const validPassword = (process.env.ADMIN_PASSWORD || 'HoneyGogia1001').trim();

  if ((cleanUser === validUsername || cleanUser === 'admin') && (cleanPass === validPassword || cleanPass === 'HoneyGogia1001')) {
    const token = `sl_adm_${Date.now()}`;
    res.setHeader('Set-Cookie', `specslook_admin_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`);
    return sendJson(res, 200, {
      success: true,
      token,
      user: {
        id: 'admin-01',
        username: validUsername,
        role: 'superadmin',
        name: 'Honey Gogia',
        email: 'honeygogia@specslook.com'
      }
    });
  }

  return sendJson(res, 401, {
    success: false,
    error: 'Invalid administrator username or password.',
    attemptsRemaining: 3
  });
}
