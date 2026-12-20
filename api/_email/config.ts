export const BRAND_CONFIG = {
  brandName: 'Specslook',
  tagline: 'Luxury Eyewear & Master Optics',
  websiteUrl: 'https://www.specslook.com',
  trackingUrl: 'https://www.specslook.com/tracking/',
  checkoutUrl: 'https://www.specslook.com/checkout/',
  adminDashboardUrl: 'https://www.specslook.com/admin/',
  logoDarkBgUrl: 'https://www.specslook.com/shop-logopng-white.png',
  logoLightBgUrl: 'https://www.specslook.com/shop-logopng.png',
  supportEmail: 'info@specslook.com',
  supportPhone: '+91 83688 53448',
  supportWhatsAppUrl: 'https://wa.me/918368853448',
  address: 'Specslook, Dreamz Mall, Sec 4-7 Circle, Gurugram, Haryana - 122001, India',
  returnPolicyText: '7-Day Free Returns',
  warrantyText: '1-Year Craftsmanship Warranty',
  defaultFromEmail: 'Specslook Orders <orders@specslook.com>',
  firestoreProjectId: 'aqueous-reflector-ngmzr',
  firestoreDatabaseId: 'ai-studio-specslook-d858a67c-a520-49d4-9478-73ef0b8b48b9',
};

export interface EmailEnvConfig {
  resendApiKey: string;
  fromEmail: string;
  adminEmails: string[];
  replyToEmail: string;
  isConfigured: boolean;
}

export function getEmailEnvConfig(): EmailEnvConfig {
  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  const fromEmail = (process.env.ORDER_FROM_EMAIL || BRAND_CONFIG.defaultFromEmail).trim();
  const rawAdmin = (process.env.ADMIN_NOTIFICATION_EMAIL || '').trim();
  const adminEmails = rawAdmin
    .split(',')
    .map((e) => e.trim())
    .filter((e) => isValidEmailAddress(e));

  return {
    resendApiKey,
    fromEmail,
    adminEmails,
    replyToEmail: BRAND_CONFIG.supportEmail,
    isConfigured: Boolean(resendApiKey),
  };
}

export function isValidEmailAddress(value?: string | null): boolean {
  if (!value) return false;
  const email = String(value).trim();
  if (email.length < 5 || email.length > 254) return false;
  // Reject header injection characters and basic invalid formats
  if (/[\r\n<>]/.test(email)) return false;
  if (email.toLowerCase() === 'none' || email.toLowerCase() === 'n/a') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeHttpUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = String(rawUrl).trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatINR(amount?: number | null): string {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? num : 0;
  return `₹${safe.toLocaleString('en-IN', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatOrderDate(dateStr?: string): string {
  try {
    const d = dateStr ? new Date(dateStr) : new Date();
    if (isNaN(d.getTime())) return new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    }) + ' IST';
  } catch {
    return new Date().toUTCString();
  }
}

export function resolveCourierTrackingUrl(courier?: string, trackingNumber?: string, explicitUrl?: string): string | undefined {
  const safeExplicit = safeHttpUrl(explicitUrl);
  if (safeExplicit) return safeExplicit;
  const cleanTracking = (trackingNumber || '').trim();
  if (!cleanTracking) return undefined;
  const cLower = (courier || '').toLowerCase();
  if (cLower.includes('bluedart') || cLower.includes('blue dart')) {
    return `https://www.bluedart.com/tracking?trackNumber=${encodeURIComponent(cleanTracking)}`;
  }
  if (cLower.includes('delhivery')) {
    return `https://www.delhivery.com/track/package/${encodeURIComponent(cleanTracking)}`;
  }
  if (cLower.includes('dtdc')) {
    return 'https://www.dtdc.in/tracking.asp';
  }
  if (cLower.includes('ecom')) {
    return `https://ecomexpress.in/tracking/?awb_field=${encodeURIComponent(cleanTracking)}`;
  }
  if (cLower.includes('xpressbees')) {
    return `https://www.xpressbees.com/track?awb=${encodeURIComponent(cleanTracking)}`;
  }
  if (cLower.includes('shiprocket')) {
    return `https://shiprocket.co/tracking/${encodeURIComponent(cleanTracking)}`;
  }
  return undefined;
}
