import fs from 'fs';
import path from 'path';
import { initialProducts, initialCategories } from '../src/data/seedData.ts';

const defaultStores = [
  {
    id: 'store-01',
    name: 'Specslook Atelier Gurugram',
    address: 'Dreamz Mall, Sector 4-7 Circle, Gurugram',
    city: 'Gurugram',
    state: 'Haryana',
    pinCode: '122001',
    phone: '+91 83688 53448',
    email: 'gurugram@specslook.com',
    hours: '10:00 AM - 09:00 PM',
    mapUrl: 'https://maps.google.com',
    isOpen: true
  }
];

const defaultCoupons = [
  {
    id: 'coup-01',
    code: 'SPECS10',
    discountType: 'percentage',
    discountValue: 10,
    minOrderValue: 1999,
    maxDiscount: 1500,
    isActive: true,
    expiryDate: '2026-12-31',
    usageCount: 84
  },
  {
    id: 'coup-02',
    code: 'LOOK20',
    discountType: 'percentage',
    discountValue: 20,
    minOrderValue: 3999,
    maxDiscount: 2000,
    isActive: true,
    expiryDate: '2026-12-31',
    usageCount: 42
  }
];

function sendJson(res: any, statusCode: number, data: any) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.end(JSON.stringify(data));
}

function loadDbData(): any {
  try {
    const rootDbFile = path.join(process.cwd(), 'data', 'specslook_db.json');
    const publicDbFile = path.join(process.cwd(), 'public', 'data', 'specslook_db.json');
    const targetFile = fs.existsSync(rootDbFile) ? rootDbFile : (fs.existsSync(publicDbFile) ? publicDbFile : null);
    if (targetFile) {
      const raw = fs.readFileSync(targetFile, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn('Error reading specslook_db.json on Vercel:', err);
  }
  return null;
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
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  const urlPath = (req.url || '').split('?')[0].toLowerCase();
  const db = loadDbData();

  // 1. HEALTH CHECK
  if (urlPath.includes('/health')) {
    return sendJson(res, 200, { status: 'healthy', gateway: 'payu', timestamp: new Date().toISOString() });
  }

  // 2. CATEGORIES
  if (urlPath.includes('/categories')) {
    return sendJson(res, 200, db?.categories || initialCategories);
  }

  // 3. STORES
  if (urlPath.includes('/stores')) {
    return sendJson(res, 200, db?.stores || defaultStores);
  }

  // 4. COUPONS
  if (urlPath.includes('/coupons')) {
    return sendJson(res, 200, db?.coupons || defaultCoupons);
  }

  // 5. ORDERS
  if (urlPath.includes('/orders')) {
    if (req.method === 'PUT') {
      const body = await parseBody(req);
      return sendJson(res, 200, {
        success: true,
        orderId: body.orderId || body.id,
        status: body.status || body.orderStatus,
        courier: body.courier || '',
        tracking: body.tracking || ''
      });
    }
    return sendJson(res, 200, db?.orders || []);
  }

  // 6. PRODUCTS (DEFAULT)
  return sendJson(res, 200, db?.products || initialProducts);
}
