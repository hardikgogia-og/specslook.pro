import fs from 'fs';
import path from 'path';
import { initialCategories } from '../src/data/seedData.ts';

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
      if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
        res.statusCode = 200;
        return res.end(JSON.stringify(parsed.categories));
      }
    }
  } catch (err) {
    console.warn('Error reading categories on Vercel:', err);
  }

  res.statusCode = 200;
  return res.end(JSON.stringify(initialCategories));
}
