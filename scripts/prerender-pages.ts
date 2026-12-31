import fs from 'fs';
import path from 'path';
import { dbService } from '../src/server/db.ts';
import { renderHomeHtml, renderCategoryHtml, renderStaticPageHtml, render404Html, replaceRootContainer, CATEGORY_CONFIGS } from '../src/server/pagePrerender.ts';
import { renderFranchiseHtml } from '../src/server/franchisePrerender.ts';
import { renderProductHtml } from '../src/server/productPrerender.ts';

function writeHtml(targetPath: string, content: string) {
  const dir = path.dirname(targetPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(targetPath, content, 'utf8');
}

export function prerenderAllPages() {
  const distDir = path.join(process.cwd(), 'dist');
  const distIndexHtml = path.join(distDir, 'index.html');

  if (!fs.existsSync(distIndexHtml)) {
    console.warn('dist/index.html not found, skipping static page prerender');
    return;
  }

  const rawBaseHtml = fs.readFileSync(distIndexHtml, 'utf8');
  const baseHtml = replaceRootContainer(rawBaseHtml, '');
  const products = dbService.getProducts();
  const stores = dbService.getStores();

  console.log(`🚀 Starting static site prerendering for Googlebot & Sitelinks (${products.length} products, ${stores.length} stores)...`);

  // 1. Prerender Homepage into dist/index.html
  const homeHtml = renderHomeHtml(baseHtml, products);
  writeHtml(distIndexHtml, homeHtml);
  console.log('  ✅ Prerendered Home (dist/index.html) with SiteNavigationElement Schema');

  // 2. Prerender Category Pages (Eyeglasses, Shades/Sunglasses, and Subcategories)
  for (const [, config] of Object.entries(CATEGORY_CONFIGS)) {
    const categoryHtml = renderCategoryHtml(baseHtml, config, products);
    
    // Primary canonical path, e.g. dist/product-category/eyeglasses/index.html
    const targetFile = path.join(distDir, ...config.canonicalPath.split('/').filter(Boolean), 'index.html');
    writeHtml(targetFile, categoryHtml);
    console.log(`  ✅ Prerendered Category: ${config.canonicalPath}`);
  }

  // 2.5 Prerender 404 Not Found Page (dist/404.html for genuine 404 responses)
  const notFoundHtml = render404Html(baseHtml);
  writeHtml(path.join(distDir, '404.html'), notFoundHtml);
  console.log('  ✅ Prerendered Custom 404.html (noindex, nofollow, store navigation)');

  // 3. Prerender Static & Service Landing Pages, Blog, and Legal
  const staticPages: Array<{
    key: 'about' | 'home-eyetest' | 'lens-guide' | 'stores' | 'contact' | 'shop' | 'blog' | 'terms' | 'privacy' | 'return-policy' | 'blog-aviator' | 'blog-polarized' | 'blog-face-shape';
    paths: string[];
  }> = [
    { key: 'about', paths: ['about'] },
    { key: 'lens-guide', paths: ['lens-guide'] },
    { key: 'home-eyetest', paths: ['home/home-eyetest'] },
    { key: 'stores', paths: ['store'] },
    { key: 'contact', paths: ['contact-us'] },
    { key: 'shop', paths: ['shop'] },
    { key: 'blog', paths: ['blog'] },
    { key: 'terms', paths: ['terms-and-conditions'] },
    { key: 'privacy', paths: ['privacy-policy'] },
    { key: 'return-policy', paths: ['return-exchange-warranty'] },
    { key: 'blog-aviator', paths: ['blog/the-legendary-aviator-style-history'] },
    { key: 'blog-polarized', paths: ['blog/polarized-vs-non-polarized-eyewear-guide'] },
    { key: 'blog-face-shape', paths: ['blog/how-to-choose-frames-for-your-face-shape'] }
  ];

  for (const page of staticPages) {
    const html = renderStaticPageHtml(baseHtml, page.key, products, stores);
    for (const p of page.paths) {
      writeHtml(path.join(distDir, ...p.split('/'), 'index.html'), html);
    }
    console.log(`  ✅ Prerendered Static: /${page.paths[0]}/`);
  }

  // 3.5 Prerender Private / Utility SPA Pages with noindex, nofollow
  const utilityPages = ['checkout', 'order-confirmation', 'confirmation', 'account', 'tracking', 'try-on', 'admin'];
  const noIndexBaseHtml = baseHtml.replace(
    '</head>',
    '<meta name="robots" content="noindex, nofollow" />\n</head>'
  );
  for (const util of utilityPages) {
    writeHtml(path.join(distDir, util, 'index.html'), noIndexBaseHtml);
    console.log(`  ✅ Prerendered Utility: /${util}/ (noindex)`);
  }

  // 4. Prerender Franchise Page
  const franchiseHtml = renderFranchiseHtml(baseHtml);
  writeHtml(path.join(distDir, 'franchise', 'index.html'), franchiseHtml);
  console.log('  ✅ Prerendered Franchise: /franchise/');

  // 5. Prerender Individual Product Pages into dist/product/{slug}/index.html
  let productCount = 0;
  for (const product of products) {
    if (!product.slug) continue;
    const productReviews = dbService.getProductReviews(product.id);
    const prodHtml = renderProductHtml(baseHtml, product, productReviews);
    writeHtml(path.join(distDir, 'product', product.slug, 'index.html'), prodHtml);
    productCount++;
  }
  console.log(`  ✅ Prerendered ${productCount} Product Pages with Schema.org Product + Offer + Reviews`);

  // 6. Ensure public/uploads/ is mirrored into dist/uploads/ for complete static deployment
  const publicUploadsDir = path.join(process.cwd(), 'public', 'uploads');
  const distUploadsDir = path.join(distDir, 'uploads');
  if (fs.existsSync(publicUploadsDir)) {
    fs.mkdirSync(distUploadsDir, { recursive: true });
    let copied = 0;
    for (const file of fs.readdirSync(publicUploadsDir)) {
      const src = path.join(publicUploadsDir, file);
      const dst = path.join(distUploadsDir, file);
      try {
        if (fs.statSync(src).isFile() && fs.statSync(src).size > 0) {
          fs.copyFileSync(src, dst);
          copied++;
        }
      } catch {}
    }
    console.log(`  ✅ Mirrored ${copied} uploaded product image(s) into dist/uploads/`);
  }

  console.log('✨ All pages successfully pre-rendered for Google Search & Sitelinks!');
}

if (process.argv[1]?.includes('prerender-pages')) {
  prerenderAllPages();
}
