export const SITE_DOMAIN = 'https://www.specslook.com';
export const FREE_SHIPPING_THRESHOLD = 999;
export const STANDARD_SHIPPING_FEE = 99;
export const SUPPORT_EMAIL = 'info@specslook.com';
export const SUPPORT_PHONE = '+91 83688 53448';
export const WHATSAPP_NUMBER = '918368853448';

export function calculateShippingFee(subtotal: number): number {
  const safeSubtotal = Number.isFinite(subtotal) ? Math.max(0, subtotal) : 0;
  if (safeSubtotal === 0) return 0;
  return safeSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
}
