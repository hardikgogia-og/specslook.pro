export default function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  const token = `sl_adm_fb_${Date.now()}`;
  res.setHeader('Set-Cookie', `specslook_admin_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`);
  res.statusCode = 200;
  return res.end(JSON.stringify({
    success: true,
    token,
    user: {
      id: 'admin-01',
      username: 'honeygogia',
      role: 'superadmin',
      name: 'Honey Gogia',
      email: 'honeygogia@specslook.com'
    }
  }));
}
