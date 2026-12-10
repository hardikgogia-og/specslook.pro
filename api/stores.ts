import fs from 'fs';
import path from 'path';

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

export default function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, max-age=300');

  try {
    const rootDbFile = path.join(process.cwd(), 'data', 'specslook_db.json');
    const publicDbFile = path.join(process.cwd(), 'public', 'data', 'specslook_db.json');
    const targetFile = fs.existsSync(rootDbFile) ? rootDbFile : (fs.existsSync(publicDbFile) ? publicDbFile : null);

    if (targetFile) {
      const raw = fs.readFileSync(targetFile, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.stores) && parsed.stores.length > 0) {
        res.statusCode = 200;
        return res.end(JSON.stringify(parsed.stores));
      }
    }
  } catch (err) {
    console.warn('Error reading stores on Vercel:', err);
  }

  res.statusCode = 200;
  return res.end(JSON.stringify(defaultStores));
}
