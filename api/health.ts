export default function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-cache');
  res.statusCode = 200;
  res.end(JSON.stringify({
    status: 'healthy',
    gateway: 'payu',
    platform: 'vercel',
    timestamp: new Date().toISOString()
  }));
}
