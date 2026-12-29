import { dbService } from '../src/server/db.ts';
import { getMerchantDiagnostics } from '../src/server/merchantFeed.ts';
import { probeImageUrlAccessible, validateProductImagesForFeed } from '../src/server/productImages.ts';

async function main() {
  const products = dbService.getProducts();
  const diag = getMerchantDiagnostics(products);

  console.log(`\n=== Specslook Product Image & Google Merchant Audit ===`);
  console.log(`Total products: ${diag.totalProducts}`);
  console.log(`Feed eligible:  ${diag.includedInFeed}`);
  console.log(`Missing images: ${diag.missingImages.length}`);
  console.log(`Image errors:   ${diag.imageIssuesCount}`);
  console.log(`With warnings:  ${diag.warningProductsCount}`);

  const externalUrls = new Set<string>();
  for (const p of products) {
    const audit = validateProductImagesForFeed(p);
    for (const url of audit.all) {
      if (/^https:\/\//i.test(url) && !url.startsWith('https://www.specslook.com/uploads/')) {
        externalUrls.add(url);
      }
    }
    if (audit.errors.length > 0 || audit.warnings.length > 0) {
      console.log(`\n[${p.id}] ${p.name}`);
      if (audit.errors.length > 0) console.log('  ERRORS:  ', audit.errors.join(' | '));
      if (audit.warnings.length > 0) console.log('  WARNINGS:', audit.warnings.join(' | '));
    }
  }

  if (process.argv.includes('--live')) {
    console.log(`\nProbing ${externalUrls.size} unique external image URLs...`);
    const bad: Array<{ url: string; reason?: string; status: number }> = [];
    for (const url of externalUrls) {
      const res = await probeImageUrlAccessible(url, 6000);
      if (!res.ok) bad.push({ url, reason: res.reason, status: res.status });
    }
    console.log(`Live check done: ${externalUrls.size - bad.length} OK, ${bad.length} FAILED`);
    bad.forEach((b) => console.log(`  FAIL [${b.status}] ${b.reason} -> ${b.url}`));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
