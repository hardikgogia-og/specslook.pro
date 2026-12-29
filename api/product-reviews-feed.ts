import fs from 'fs';
import path from 'path';

function escapeXml(unsafe: string): string {
  return String(unsafe || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapCdata(str: string): string {
  return `<![CDATA[${String(str || '').replace(/]]>/g, ']]&gt;')}]]>`;
}

function sendXml(res: any, xml: string) {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=900, stale-while-revalidate=1800');
  res.setHeader('X-Robots-Tag', 'all');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.statusCode = 200;
  if (typeof res.status === 'function') res.status(200);
  if (typeof res.send === 'function') return res.send(xml);
  return res.end(xml);
}

export default function handler(_req: any, res: any) {
  try {
    const publicPath = path.join(process.cwd(), 'public', 'product-reviews-feed.xml');
    const distPath = path.join(process.cwd(), 'dist', 'product-reviews-feed.xml');
    const targetFile = fs.existsSync(publicPath) ? publicPath : (fs.existsSync(distPath) ? distPath : null);
    if (targetFile) {
      const content = fs.readFileSync(targetFile, 'utf8');
      if (content && content.includes('<feed')) {
        return sendXml(res, content);
      }
    }

    const dbFile = path.join(process.cwd(), 'data', 'specslook_db.json');
    const pubDbFile = path.join(process.cwd(), 'public', 'data', 'specslook_db.json');
    const dbTarget = fs.existsSync(dbFile) ? dbFile : (fs.existsSync(pubDbFile) ? pubDbFile : null);
    let products: any[] = [];
    let reviews: any[] = [];
    if (dbTarget) {
      const parsed = JSON.parse(fs.readFileSync(dbTarget, 'utf8'));
      if (Array.isArray(parsed?.products)) products = parsed.products;
      if (Array.isArray(parsed?.reviews)) reviews = parsed.reviews;
    }

    const sourceName = (process.env.GOOGLE_MERCHANT_REVIEW_DATA_SOURCE_NAME || 'WEBSITE-SPECSLOOK.COM').trim();
    const nodes = reviews.map((rev: any) => {
      const prod = products.find((p: any) => p.id === rev.productId || p.slug === rev.productId);
      const productName = prod?.name || 'Specslook Eyewear';
      const productUrl = `https://www.specslook.com/product/${encodeURIComponent(prod?.slug || rev.productId)}/`;
      const sku = prod?.sku || prod?.id || rev.productId;
      const ts = /^\d{4}-\d{2}-\d{2}$/.test(String(rev.createdAt || ''))
        ? `${rev.createdAt}T12:00:00Z`
        : new Date(rev.createdAt || Date.now()).toISOString();

      return `    <review>
      <review_id>${escapeXml(rev.id)}</review_id>
      <reviewer><name>${wrapCdata(rev.customerName || 'Verified Buyer')}</name></reviewer>
      <review_timestamp>${escapeXml(ts)}</review_timestamp>
      <title>${wrapCdata(rev.title || `${productName} Review`)}</title>
      <content>${wrapCdata(rev.comment || '')}</content>
      <review_url type="group">${escapeXml(productUrl)}</review_url>
      <ratings><overall min="1" max="5">${Math.min(5, Math.max(1, Number(rev.rating) || 5))}</overall></ratings>
      <products>
        <product>
          <product_ids>
            <mpns><mpn>${escapeXml(sku)}</mpn></mpns>
            <skus><sku>${escapeXml(sku)}</sku></skus>
            <brands><brand>Specslook</brand></brands>
          </product_ids>
          <product_name>${wrapCdata(productName)}</product_name>
          <product_url>${escapeXml(productUrl)}</product_url>
        </product>
      </products>
      <collection_method>${rev.verifiedPurchase !== false ? 'after_fulfillment' : 'unsolicited'}</collection_method>
    </review>`;
    });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:vc="http://www.w3.org/2007/XMLSchema-versioning"
      xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
      xsi:noNamespaceSchemaLocation="http://www.google.com/shopping/reviews/schema/product/2.3/product_reviews.xsd">
  <version>2.3</version>
  <aggregator><name>${escapeXml(sourceName)}</name></aggregator>
  <publisher><name>Specslook</name><favicon>https://www.specslook.com/favicon.ico</favicon></publisher>
  <reviews>
${nodes.join('\n')}
  </reviews>
</feed>`;

    return sendXml(res, xml);
  } catch (err: any) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.statusCode = 500;
    return res.end('Error generating product reviews feed: ' + (err?.message || ''));
  }
}
