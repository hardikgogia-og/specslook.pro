import fs from 'fs';
import path from 'path';
import { buildEnterpriseSitemaps, SITE_DOMAIN } from '../src/server/sitemapCore.ts';

function sendXml(res: any, xml: string, status = 200) {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=1800, stale-while-revalidate=3600');
  res.setHeader('X-Robots-Tag', 'all');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.statusCode = status;
  if (typeof res.status === 'function') {
    res.status(status);
  }
  if (typeof res.send === 'function') {
    return res.send(xml);
  }
  return res.end(xml);
}

function resolveRequestedFilename(req: any): string {
  const type = String(req.query?.type || '').toLowerCase().trim();
  const pageRaw = String(req.query?.page || '1').trim();
  const page = Math.max(1, parseInt(pageRaw, 10) || 1);

  if (type === 'pages') return 'sitemap-pages.xml';
  if (type === 'categories') return 'sitemap-categories.xml';
  if (type === 'blog' || type === 'blogs') return 'sitemap-blog.xml';
  if (type === 'images') return 'sitemap-images.xml';
  if (type === 'products') return `sitemap-products-${page}.xml`;
  if (type === 'index') return 'sitemap.xml';

  const urlPath = String(req.url || '').split('?')[0].toLowerCase();
  const baseName = urlPath.split('/').filter(Boolean).pop() || '';
  if (baseName.endsWith('.xml') && baseName.startsWith('sitemap')) {
    return baseName;
  }
  return 'sitemap.xml';
}

export default function handler(req: any, res: any) {
  try {
    const filename = resolveRequestedFilename(req);

    // 1. Dynamic generation from bundled specslook_db.json so changes stay authoritative
    const dbFile = path.join(process.cwd(), 'data', 'specslook_db.json');
    const pubDbFile = path.join(process.cwd(), 'public', 'data', 'specslook_db.json');
    const dbTarget = fs.existsSync(dbFile) ? dbFile : (fs.existsSync(pubDbFile) ? pubDbFile : null);

    if (dbTarget) {
      const parsed = JSON.parse(fs.readFileSync(dbTarget, 'utf8'));
      const bundle = buildEnterpriseSitemaps({
        products: Array.isArray(parsed?.products) ? parsed.products : [],
        categories: Array.isArray(parsed?.categories) ? parsed.categories : [],
        blogs: Array.isArray(parsed?.blogs) ? parsed.blogs : [],
        baseUrl: SITE_DOMAIN,
      });

      if (bundle.files[filename]) {
        return sendXml(res, bundle.files[filename], 200);
      }

      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.statusCode = 404;
      return res.end(`Sitemap shard not found: ${filename}`);
    }

    // 2. Fallback: Prebuilt static XML file on disk
    const publicPath = path.join(process.cwd(), 'public', filename);
    const distPath = path.join(process.cwd(), 'dist', filename);
    const staticFile = fs.existsSync(publicPath) ? publicPath : (fs.existsSync(distPath) ? distPath : null);
    if (staticFile) {
      return sendXml(res, fs.readFileSync(staticFile, 'utf8'), 200);
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.statusCode = 404;
    return res.end(`Sitemap not found: ${filename}`);
  } catch (err: any) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.statusCode = 500;
    return res.end('Error generating sitemap: ' + (err?.message || ''));
  }
}
