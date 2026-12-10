export default function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Set-Cookie', 'specslook_admin_session=; Path=/; HttpOnly; Max-Age=0');
  res.statusCode = 200;
  res.end(JSON.stringify({ success: true }));
}
