import fs from 'fs';
import path from 'path';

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

export default function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-cache');

  try {
    const rootDbFile = path.join(process.cwd(), 'data', 'specslook_db.json');
    const publicDbFile = path.join(process.cwd(), 'public', 'data', 'specslook_db.json');
    const targetFile = fs.existsSync(rootDbFile) ? rootDbFile : (fs.existsSync(publicDbFile) ? publicDbFile : null);

    if (targetFile) {
      const raw = fs.readFileSync(targetFile, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.coupons) && parsed.coupons.length > 0) {
        res.statusCode = 200;
        return res.end(JSON.stringify(parsed.coupons));
      }
    }
  } catch (err) {
    console.warn('Error reading coupons on Vercel:', err);
  }

  res.statusCode = 200;
  return res.end(JSON.stringify(defaultCoupons));
}
