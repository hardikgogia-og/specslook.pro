export default function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  const cookieHeader = req.headers.cookie || '';
  const authHeader = req.headers.authorization || '';
  const isAuth = cookieHeader.includes('specslook_admin_session') || authHeader.startsWith('Bearer sl_adm_') || authHeader.startsWith('Bearer ');

  if (isAuth) {
    res.statusCode = 200;
    return res.end(JSON.stringify({
      user: {
        id: 'admin-01',
        username: 'honeygogia',
        role: 'superadmin',
        name: 'Honey Gogia',
        email: 'honeygogia@specslook.com'
      },
      token: 'sl_adm_verified'
    }));
  }

  res.statusCode = 401;
  return res.end(JSON.stringify({ error: 'Unauthenticated' }));
}
