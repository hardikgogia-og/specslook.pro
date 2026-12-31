import sl1StoreImg from '../assets/images/sl1_store.webp';
import sl2StoreImg from '../assets/images/sl2_store.webp';
import sl3StoreImg from '../assets/images/sl3_store.webp';
import sl4StoreImg from '../assets/images/sl4_store.webp';
import sl5StoreImg from '../assets/images/sl5_store.webp';
import { StoreLocation } from '../types.ts';

export { sl1StoreImg, sl2StoreImg, sl3StoreImg, sl4StoreImg, sl5StoreImg };

export const storeImages: Record<string, string> = {
  'store-sl1': sl1StoreImg,
  'store-sl2': sl2StoreImg,
  'store-sl3': sl3StoreImg,
  'store-sl4': sl4StoreImg,
  'store-sl5': sl5StoreImg,
};

/**
 * Returns true only for SL1 (Dreamz Mall Mini Store), avoiding substring collisions with SL10–SL15.
 */
export function isMiniStore(store: Partial<StoreLocation> | null | undefined): boolean {
  if (!store) return false;
  const id = (store.id || '').toLowerCase().trim();
  if (id === 'store-sl1' || id === 'sl-01' || id === 'sl1') return true;
  return /\bsl1\b/i.test(store.name || '');
}

const BUNDLED_OR_LEGACY_STORE_RE = /^\/(?:src\/)?assets\/(?:stores\/|images\/)?sl([1-5])[-_]store(?:\.|-[a-z0-9]+)/i;

export function getStoreImage(store: Partial<StoreLocation> | null | undefined): string {
  if (!store) return '';

  const rawImg = (store.image || (store as { imageUrl?: string }).imageUrl || '').trim();
  const bundledMatch = rawImg.match(BUNDLED_OR_LEGACY_STORE_RE);

  if (bundledMatch) {
    const key = `store-sl${bundledMatch[1]}`;
    if (storeImages[key]) return storeImages[key];
  }

  // Always prefer valid custom uploaded/pasted photos over static defaults
  // Ignore unresolvable Vite source paths (/src/...) so they never 404 in production
  if (rawImg && !bundledMatch && !rawImg.startsWith('/src/')) {
    return rawImg;
  }

  // Exact ID mapping for the 5 flagship Gurugram stores
  const idKey = (store.id || '').toLowerCase().trim();
  if (idKey && storeImages[idKey]) {
    return storeImages[idKey];
  }

  // Word-boundary name match strictly for SL1–SL5 (prevents SL10–SL15 matching SL1)
  const nameMatch = (store.name || '').match(/\bsl([1-5])\b/i);
  if (nameMatch) {
    const key = `store-sl${nameMatch[1]}`;
    if (storeImages[key]) return storeImages[key];
  }

  // No photo assigned yet — caller renders a clean placeholder instead of reusing SL1
  return '';
}
