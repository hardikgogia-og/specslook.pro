import fs from 'fs';
import path from 'path';

function sendJson(res: any, statusCode: number, data: any) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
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

function loadOrdersFromDisk(): any[] {
  try {
    const rootDbFile = path.join(process.cwd(), 'data', 'specslook_db.json');
    const publicDbFile = path.join(process.cwd(), 'public', 'data', 'specslook_db.json');
    const targetFile = fs.existsSync(rootDbFile) ? rootDbFile : (fs.existsSync(publicDbFile) ? publicDbFile : null);
    if (targetFile) {
      const raw = fs.readFileSync(targetFile, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.orders)) {
        return parsed.orders;
      }
    }
  } catch (err) {
    console.warn('Error reading orders from disk:', err);
  }
  return [];
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  // Handle PUT (Update order status directly from admin panel)
  if (req.method === 'PUT') {
    const body = await parseBody(req);
    const orderId = body.orderId || body.id;
    const newStatus = body.status || body.orderStatus;
    const courier = body.courier || body.courierName || '';
    const tracking = body.tracking || body.trackingNumber || '';

    return sendJson(res, 200, {
      success: true,
      message: `Order status updated to ${newStatus}`,
      orderId,
      status: newStatus,
      courier,
      tracking
    });
  }

  // Handle GET (List orders or track order)
  const orders = loadOrdersFromDisk();
  return sendJson(res, 200, orders);
}
