export default function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-cache');
  res.statusCode = 200;
  res.end(JSON.stringify({
    name: 'Specslook API',
    status: 'online',
    version: '1.0.0',
    gateway: 'payu',
    endpoints: [
      '/api/payments/payu/initiate',
      '/api/payments/payu/callback',
      '/api/payments/payu/config',
      '/api/health'
    ]
  }));
}
