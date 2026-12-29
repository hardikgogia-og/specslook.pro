import fs from 'fs';
import path from 'path';
import { dbService } from '../src/server/db.ts';
import { generateMerchantFeedXml } from '../src/server/merchantFeed.ts';
import { saveSitemapFiles } from '../src/server/sitemapGenerator.ts';
import { saveLlmsFiles } from '../src/server/llmsGenerator.ts';
import { saveProductReviewsFeedFiles } from '../src/server/merchantReviews.ts';

export function generateFeeds() {
  const products = dbService.getProducts();
  const reviews = dbService.getAllReviews();

  // 1. Google Merchant Center Feed XML
  const feedXml = generateMerchantFeedXml(products);

  // Target folders
  const publicDir = path.join(process.cwd(), 'public');
  const distDir = path.join(process.cwd(), 'dist');

  if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });

  // Write merchant-feed.xml
  fs.writeFileSync(path.join(publicDir, 'merchant-feed.xml'), feedXml, 'utf8');
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, 'merchant-feed.xml'), feedXml, 'utf8');
  }
  console.log(`✅ Generated merchant-feed.xml (${feedXml.length} bytes, ${products.length} products)`);

  // 2. Enterprise XML Sitemap Index & Child Sitemaps (Pages, Categories, Blog, Sharded Products, Images)
  const { urlCount, result, writtenFiles } = saveSitemapFiles({ products });
  console.log(`✅ Generated sitemap.xml index + ${writtenFiles.length - 1} sub-sitemaps (${urlCount} canonical URLs, ${result.imageCount} images)`);

  // 3. Google Merchant Center Product Reviews Feed XML (v2.3 — Data Source 10808654970)
  const reviewFeed = saveProductReviewsFeedFiles(reviews, products);
  console.log(`✅ Generated product-reviews-feed.xml (${reviewFeed.bytes} bytes, ${reviewFeed.count} reviews)`);

  // 4. AI & Gemini Crawler Manifests (llms.txt & llms-full.txt with all products & verified reviews)
  const llms = saveLlmsFiles({ products, reviews });
  console.log(`✅ Generated llms.txt (${llms.llmsBytes} bytes) & llms-full.txt (${llms.llmsFullBytes} bytes)`);
}

if (process.argv[1]?.includes('generate-feeds')) {
  generateFeeds();
}
