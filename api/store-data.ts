import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

function verifyAdminRequest(req: any): boolean {
  const secret = (process.env.JWT_SECRET || '').trim();
  let token = '';
  const authHeader = String(req?.headers?.authorization || '').trim();
  if (/^bearer\s+/i.test(authHeader)) {
    token = authHeader.replace(/^bearer\s+/i, '').trim();
  } else {
    const cookieHeader = String(req?.headers?.cookie || '');
    const m = cookieHeader.match(/(?:^|;\s*)specslook_admin_session=([^;]+)/);
    if (m && m[1]) {
      try { token = decodeURIComponent(m[1]); } catch { token = m[1]; }
    }
  }
  if (!secret || !token || !token.startsWith('sl_adm_')) return false;
  const raw = token.slice('sl_adm_'.length);
  const dotIdx = raw.lastIndexOf('.');
  if (dotIdx <= 0) return false;
  const payloadB64 = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  if (!payloadB64 || !sig) return false;
  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    return Boolean(parsed && typeof parsed.exp === 'number' && parsed.exp > Date.now() && parsed.user);
  } catch {
    return false;
  }
}

function mailEsc(v: unknown): string {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function mailValid(e?: string): boolean {
  return Boolean(e && e.length >= 5 && e.length <= 254 && !/[\r\n<>]/.test(e) && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim()));
}

async function sendOrderStatusMailStandalone(opts: {
  to: string;
  orderNumber: string;
  status: string;
  courier?: string;
  tracking?: string;
  trackingUrl?: string;
  note?: string;
}) {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey || !mailValid(opts.to)) return;
  const s = opts.status.toLowerCase().replace(/[\s-]+/g, '_');
  const labels: Record<string, { subject: string; heading: string; sub: string; color: string }> = {
    processing: { subject: `Order ${opts.orderNumber} Is Being Processed | Specslook`, heading: 'Your Order Is Being Crafted', sub: `Our optical lab has started processing order ${opts.orderNumber}.`, color: '#171717' },
    lens_fitting: { subject: `Order ${opts.orderNumber} Is Being Processed | Specslook`, heading: 'Your Lenses Are Being Fitted', sub: `Precision lenses are being fitted for order ${opts.orderNumber}.`, color: '#171717' },
    packed: { subject: `Order ${opts.orderNumber} Is Packed | Specslook`, heading: 'Packed & Ready for Dispatch', sub: `Order ${opts.orderNumber} passed inspection and is packed.`, color: '#171717' },
    shipped: { subject: `Shipped: Order ${opts.orderNumber} | Specslook`, heading: 'Your Eyewear Is On the Way', sub: `Order ${opts.orderNumber} shipped${opts.courier ? ` via ${opts.courier}` : ''}${opts.tracking ? ` (AWB: ${opts.tracking})` : ''}.`, color: '#065F46' },
    out_for_delivery: { subject: `Out for Delivery: Order ${opts.orderNumber} | Specslook`, heading: 'Arriving Today', sub: `Your prepaid order ${opts.orderNumber} is out for delivery.`, color: '#065F46' },
    delivered: { subject: `Delivered: Order ${opts.orderNumber} | Specslook`, heading: 'Your Order Has Been Delivered', sub: `Enjoy your Specslook eyewear! Eligible for Easy Returns under our terms.`, color: '#065F46' },
    delayed: { subject: `Delivery Update: Order ${opts.orderNumber} | Specslook`, heading: 'Update on Your Delivery Timeline', sub: opts.note || `Order ${opts.orderNumber} is experiencing a slight delay.`, color: '#92400E' },
    on_hold: { subject: `Order ${opts.orderNumber} Is On Hold | Specslook`, heading: 'Your Order Is On Hold', sub: opts.note || `Please contact concierge regarding order ${opts.orderNumber}.`, color: '#92400E' },
    cancelled: { subject: `Order Cancelled: ${opts.orderNumber} | Specslook`, heading: 'Your Order Has Been Cancelled', sub: opts.note || `Order ${opts.orderNumber} has been cancelled.`, color: '#991B1B' },
  };
  const meta = labels[s];
  if (!meta) return;
  const trackUrl = opts.trackingUrl || 'https://www.specslook.com/tracking/';
  let from = (process.env.ORDER_FROM_EMAIL || 'Specslook Orders <orders@specslook.com>').trim();
  const fallbackFrom = 'Specslook Orders <orders@send.specslook.com>';
  const html = `<!DOCTYPE html><html><body style="margin:0;padding:24px 12px;background:#F4F4F5;font-family:-apple-system,Segoe UI,Arial,sans-serif;"><table width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFF;border:1px solid #E5E5E5;"><tr><td style="background:#0A0A0A;padding:20px;border-bottom:3px solid #DC2626;text-align:center;"><img src="https://www.specslook.com/shop-logopng-white.png" alt="Specslook" width="140" /></td></tr><tr><td style="padding:26px;"><h1 style="margin:0 0 8px;font-size:21px;font-weight:900;color:${meta.color};">${mailEsc(meta.heading)}</h1><p style="margin:0 0 16px;font-size:14px;color:#525252;">${mailEsc(meta.sub)}</p>${opts.courier || opts.tracking ? `<div style="padding:12px;background:#FAFAFA;border:1px solid #E5E5E5;font-size:13px;margin-bottom:16px;">${opts.courier ? `<div><strong>Courier:</strong> ${mailEsc(opts.courier)}</div>` : ''}${opts.tracking ? `<div><strong>Tracking #:</strong> ${mailEsc(opts.tracking)}</div>` : ''}</div>` : ''}<a href="${mailEsc(trackUrl)}" style="display:inline-block;background:#0A0A0A;color:#FFF;text-decoration:none;font-size:12px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;padding:12px 24px;">Track Your Order</a></td></tr><tr><td style="background:#0A0A0A;color:#A3A3A3;padding:16px 24px;font-size:11px;">Specslook &bull; info@specslook.com &bull; +91 83688 53448 &bull; Easy Returns</td></tr></table></body></html>`;
  const key = `ord-${s}:${opts.orderNumber}:${opts.tracking || 'std'}`.slice(0, 120);
  for (let i = 0; i < 2; i++) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify({ from, to: [opts.to.trim()], subject: meta.subject, html, text: `${meta.heading} — ${opts.orderNumber}\n${meta.sub}\nTrack: ${trackUrl}`, reply_to: 'info@specslook.com' }),
    });
    if (r.ok) return;
    const d = await r.json().catch(() => ({} as any));
    if (r.status === 403 && from !== fallbackFrom && String(d?.message || '').toLowerCase().includes('not verified')) {
      from = fallbackFrom;
      continue;
    }
    break;
  }
}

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

const defaultCategories = [
  { id: 'cat-01', name: 'Eyeglasses', slug: 'eyeglasses', description: 'Prescription eyewear & titanium optical frames' },
  { id: 'cat-02', name: 'Shades & Sunglasses', slug: 'sunglasses', description: 'Polarized shades, UV400 aviators & wayfarers' },
  { id: 'cat-03', name: 'Clip-On Attachments', slug: 'attachments', description: 'Magnetic 6-in-1 polarized sunglasses clip-ons' },
  { id: 'cat-04', name: 'SpecPolar Polarized', slug: 'polarized', description: 'Anti-glare high-definition polarized lenses' }
];

const defaultCoupons = [
  {
    id: 'coup-newyear',
    code: 'SPECS27',
    discountType: 'percentage',
    discountValue: 10,
    minOrderValue: 1999,
    isActive: true,
    expiryDate: '2027-12-31',
    usageCount: 0
  },
  {
    id: 'coup-03',
    code: 'WELCOME500',
    discountType: 'flat',
    discountValue: 500,
    minOrderValue: 2499,
    isActive: true,
    expiryDate: '2026-12-31',
    usageCount: 113
  }
];

function getMergedCoupons(db: any): any[] {
  const byCode = new Map<string, any>();
  for (const c of defaultCoupons) {
    if (c?.code) byCode.set(c.code.trim().toUpperCase(), c);
  }
  if (Array.isArray(db?.coupons)) {
    for (const c of db.coupons) {
      if (c?.code) byCode.set(String(c.code).trim().toUpperCase(), c);
    }
  }
  return Array.from(byCode.values());
}

function isCouponExpired(expiryDate?: string): boolean {
  if (!expiryDate) return false;
  const trimmed = String(expiryDate).trim();
  const expiry = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? new Date(`${trimmed}T23:59:59.999Z`)
    : new Date(trimmed);
  return !isNaN(expiry.getTime()) && expiry < new Date();
}

// In-memory runtime order cache for dynamic updates and Vercel execution
const runtimeOrders = new Map<string, any>();

function sendJson(res: any, statusCode: number, data: any) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.end(JSON.stringify(data));
}

function loadDbData(): any {
  try {
    const rootDbFile = path.join(process.cwd(), 'data', 'specslook_db.json');
    const publicDbFile = path.join(process.cwd(), 'public', 'data', 'specslook_db.json');
    const targetFile = fs.existsSync(rootDbFile) ? rootDbFile : (fs.existsSync(publicDbFile) ? publicDbFile : null);
    if (targetFile) {
      const raw = fs.readFileSync(targetFile, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn('Error reading specslook_db.json on Vercel:', err);
  }
  return null;
}

async function parseBody(req: any): Promise<any> {
  if (req.body) {
    if (typeof req.body === 'string') {
      try {
        const trimmed = req.body.trim();
        if (trimmed.startsWith('{') || trimmed.startsWith('[')) return JSON.parse(trimmed);
        const params = new URLSearchParams(trimmed);
        const result: Record<string, any> = {};
        params.forEach((v, k) => { result[k] = v; });
        return result;
      } catch {
        return {};
      }
    }
    if (Buffer.isBuffer(req.body)) {
      try {
        const str = req.body.toString('utf-8').trim();
        if (str.startsWith('{') || str.startsWith('[')) return JSON.parse(str);
        const params = new URLSearchParams(str);
        const result: Record<string, any> = {};
        params.forEach((v, k) => { result[k] = v; });
        return result;
      } catch {
        return {};
      }
    }
    if (typeof req.body === 'object' && req.body !== null) {
      return req.body;
    }
  }

  if (req.readableEnded || req.complete) {
    return {};
  }

  return new Promise((resolve) => {
    let raw = '';
    const timer = setTimeout(() => resolve({}), 2000);
    req.on('data', (chunk: any) => { raw += chunk; });
    req.on('end', () => {
      clearTimeout(timer);
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); }
    });
    req.on('error', () => {
      clearTimeout(timer);
      resolve({});
    });
  });
}

function formatFsOrderToOrder(docId: string, fields: any): any {
  const getStr = (f: any) => f?.stringValue || '';
  const getNum = (f: any) => Number(f?.integerValue || f?.doubleValue || 0);

  const txnid = getStr(fields.txnid) || docId;
  const status = getStr(fields.status) || 'processing';
  const payStatus = getStr(fields.payStatus) || 'pending';
  const courier = getStr(fields.courier);
  const tracking = getStr(fields.tracking);
  const custName = getStr(fields.custName) || 'Valued Customer';
  const custPhone = getStr(fields.custPhone);
  const custEmail = getStr(fields.custEmail);
  const address = getStr(fields.address) || 'Delivery Address Provided at Checkout';
  const city = getStr(fields.city) || 'India';
  const total = getNum(fields.total);

  const orderStatusMap: Record<string, string> = {
    processing: payStatus === 'paid' ? 'Confirmed' : 'Pending',
    lens_fitting: 'Processing',
    shipped: 'Shipped',
    delivered: 'Delivered',
    cancelled: 'Cancelled'
  };
  const orderStatus = orderStatusMap[status] || (payStatus === 'paid' ? 'Confirmed' : 'Pending');

  let trackingUrl = '';
  if (tracking) {
    const cLower = courier.toLowerCase();
    if (cLower.includes('bluedart')) {
      trackingUrl = `https://www.bluedart.com/tracking?trackNumber=${encodeURIComponent(tracking)}`;
    } else if (cLower.includes('delhivery')) {
      trackingUrl = `https://www.delhivery.com/track/package/${encodeURIComponent(tracking)}`;
    } else if (cLower.includes('dtdc')) {
      trackingUrl = 'https://www.dtdc.in/tracking.asp';
    } else {
      trackingUrl = `https://www.google.com/search?q=${encodeURIComponent((courier || 'courier') + ' tracking ' + tracking)}`;
    }
  }

  // Parse items from arrayValue if present
  const items: any[] = [];
  if (fields.items?.arrayValue?.values) {
    for (const val of fields.items.arrayValue.values) {
      const itMap = val.mapValue?.fields || {};
      items.push({
        productId: getStr(itMap.id) || 'prod',
        productName: getStr(itMap.name) || 'Specslook Luxury Eyewear',
        price: getNum(itMap.price),
        quantity: Math.max(1, getNum(itMap.qty)),
        total: getNum(itMap.price) * Math.max(1, getNum(itMap.qty)),
        selectedLensType: getStr(itMap.lensType) || undefined
      });
    }
  }

  if (items.length === 0) {
    items.push({
      productId: 'prod-specslook',
      productName: 'Specslook Luxury Eyewear',
      price: total || 1999,
      quantity: 1,
      total: total || 1999
    });
  }

  const createdAt = fields.createdAt?.timestampValue || new Date().toISOString();
  const rawCustomEst = getStr(fields.estimatedDeliveryDate).trim();
  let estDate = '';
  if (rawCustomEst) {
    const customParsed = /^\d{4}-\d{2}-\d{2}$/.test(rawCustomEst)
      ? new Date(`${rawCustomEst}T12:00:00`)
      : new Date(rawCustomEst);
    estDate = !Number.isNaN(customParsed.getTime()) && !rawCustomEst.toLowerCase().includes('dispatches')
      ? customParsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
      : rawCustomEst;
  } else {
    const estObj = new Date(createdAt);
    if (!Number.isNaN(estObj.getTime())) {
      estObj.setHours(0, 0, 0, 0);
      estObj.setDate(estObj.getDate() + 7);
    }
    estDate = Number.isNaN(estObj.getTime())
      ? ''
      : estObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  const itemsSubtotal = items.reduce((sum, it) => sum + (Number(it.total) || 0), 0);
  const inferredDiscount = itemsSubtotal > total ? itemsSubtotal - total : 0;

  return {
    id: docId,
    orderNumber: txnid,
    createdAt,
    customer: {
      fullName: custName,
      phone: custPhone,
      email: custEmail,
      addressLine1: address,
      city,
      state: 'India',
      pinCode: '',
      country: 'India'
    },
    items,
    subtotal: itemsSubtotal > 0 ? itemsSubtotal : total,
    discount: inferredDiscount,
    shippingFee: 0,
    total,
    paymentMethod: 'payu',
    paymentStatus: payStatus === 'paid' ? 'Paid' : (payStatus === 'failed' ? 'Failed' : 'Pending'),
    paymentTransactionId: txnid,
    orderStatus,
    courierName: courier || (status === 'shipped' ? 'BlueDart Air Express' : undefined),
    trackingNumber: tracking || undefined,
    trackingUrl: trackingUrl || undefined,
    estimatedDeliveryDate: estDate,
    hasCustomDeliveryDate: Boolean(rawCustomEst),
    timeline: [
      {
        status: 'Pending',
        timestamp: createdAt,
        note: 'Order placed securely via Specslook Checkout'
      },
      ...(payStatus === 'paid' ? [{
        status: 'Confirmed',
        timestamp: createdAt,
        note: 'Payment verified successfully via PayU'
      }] : []),
      ...(status === 'lens_fitting' ? [{
        status: 'Processing',
        timestamp: new Date().toISOString(),
        note: 'Custom lenses being cut and fitted in optical laboratory'
      }] : []),
      ...(status === 'shipped' || status === 'delivered' ? [{
        status: 'Shipped',
        timestamp: new Date().toISOString(),
        note: `Dispatched with ${courier || 'Express Courier'} (AWB: ${tracking || 'In Transit'})`
      }] : []),
      ...(status === 'delivered' ? [{
        status: 'Delivered',
        timestamp: new Date().toISOString(),
        note: 'Package safely delivered to customer address'
      }] : [])
    ]
  };
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  const fullUrl = req.url || '';
  const urlPath = fullUrl.split('?')[0].toLowerCase();
  const db = loadDbData();

  // 1. HEALTH CHECK
  if (urlPath.includes('/health')) {
    return sendJson(res, 200, { status: 'healthy', gateway: 'payu', timestamp: new Date().toISOString() });
  }

  // 2. CATEGORIES
  if (urlPath.includes('/categories')) {
    return sendJson(res, 200, db?.categories || defaultCategories);
  }

  // 3. STORES
  if (urlPath.includes('/stores')) {
    return sendJson(res, 200, db?.stores || defaultStores);
  }

  // 4. COUPONS (GET list & POST /api/coupons/apply)
  if (urlPath.includes('/coupons')) {
    const mergedCoupons = getMergedCoupons(db);

    if (urlPath.includes('/apply') && req.method === 'POST') {
      const body = await parseBody(req);
      const code = String(body?.code || '').trim().toUpperCase();
      if (!code) {
        return sendJson(res, 400, { error: 'Please enter a coupon code' });
      }

      const rawSubtotal = Number(body?.cartSubtotal ?? body?.orderTotal ?? body?.subtotal ?? 0);
      const cartSubtotal = Number.isFinite(rawSubtotal) ? rawSubtotal : 0;

      const coupon = mergedCoupons.find(c => String(c?.code || '').trim().toUpperCase() === code);
      if (!coupon) {
        return sendJson(res, 404, { error: 'Invalid coupon code. Try SPECS27 for Flat 10% off on orders above ₹1,999' });
      }

      if (coupon.isActive === false) {
        return sendJson(res, 400, { error: 'This coupon is currently inactive' });
      }

      if (isCouponExpired(coupon.expiryDate)) {
        return sendJson(res, 400, { error: 'This coupon has expired' });
      }

      if (cartSubtotal > 0 && coupon.minOrderValue && cartSubtotal < Number(coupon.minOrderValue)) {
        return sendJson(res, 400, {
          error: `Coupon applies on minimum order value of ₹${Number(coupon.minOrderValue).toLocaleString('en-IN')}`
        });
      }

      let discount = 0;
      if (coupon.discountType === 'percentage') {
        const base = cartSubtotal > 0 ? cartSubtotal : (Number(coupon.minOrderValue) || 2000);
        discount = Math.round((base * (Number(coupon.discountValue) || 10)) / 100);
        if (coupon.maxDiscount && discount > Number(coupon.maxDiscount)) {
          discount = Number(coupon.maxDiscount);
        }
      } else {
        discount = Number(coupon.discountValue) || 500;
      }

      discount = cartSubtotal > 0
        ? Math.min(cartSubtotal, Math.max(0, Number.isFinite(discount) ? discount : 0))
        : Math.max(0, Number.isFinite(discount) ? discount : 0);

      return sendJson(res, 200, {
        code: coupon.code,
        discount,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        message: `Coupon ${coupon.code} applied! You saved ₹${discount.toLocaleString('en-IN')}`
      });
    }

    return sendJson(res, 200, mergedCoupons.filter(c => String(c?.code || '').trim().toUpperCase() !== 'WELCOME500'));
  }

  // 5. ORDER TRACKING: /api/orders/track/:query (returns all matching orders sorted newest first)
  if (urlPath.includes('/orders/track') || urlPath.includes('/track/')) {
    const rawMatch = fullUrl.match(/\/track\/([^/?#]+)/i);
    const rawQuery = rawMatch ? decodeURIComponent(rawMatch[1]).trim() : '';
    const query = rawQuery.toLowerCase();
    const cleanDigits = query.replace(/\D/g, '');
    const qLast10 = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : '';

    if (!rawQuery) {
      return sendJson(res, 400, { error: 'Please enter an Order Number or phone number.' });
    }

    const matchesOrder = (o: any, extraId?: string) => {
      const numMatch = o.orderNumber && String(o.orderNumber).toLowerCase() === query;
      const idMatch = (extraId && extraId.toLowerCase() === query) || (o.id && String(o.id).toLowerCase() === query);
      const txnMatch = o.paymentTransactionId && String(o.paymentTransactionId).toLowerCase() === query;
      const phoneDigits = o.customer?.phone ? String(o.customer.phone).replace(/\D/g, '') : '';
      const phoneMatch = Boolean(
        qLast10 &&
        phoneDigits.length >= 10 &&
        (phoneDigits.slice(-10) === qLast10 || phoneDigits.includes(cleanDigits))
      );
      return numMatch || idMatch || txnMatch || phoneMatch;
    };

    const normalizeDeliveryDate = (o: any) => {
      const estStr = String(o.estimatedDeliveryDate || '').trim();
      if (estStr) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(estStr)) {
          const parsed = new Date(`${estStr}T12:00:00`);
          if (!Number.isNaN(parsed.getTime())) {
            return {
              ...o,
              hasCustomDeliveryDate: true,
              estimatedDeliveryDate: parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
            };
          }
        }
        return { ...o, hasCustomDeliveryDate: true };
      }
      const hasPreBook = Array.isArray(o.items) && o.items.some((it: any) => it?.isPreBook);
      if (hasPreBook || !o.createdAt) return o;
      const base = new Date(o.createdAt);
      if (Number.isNaN(base.getTime())) return o;
      base.setHours(0, 0, 0, 0);
      base.setDate(base.getDate() + 7);
      return {
        ...o,
        estimatedDeliveryDate: base.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
      };
    };

    const foundByKey = new Map<string, any>();

    // A. Check runtime orders in memory first
    for (const [id, ro] of runtimeOrders.entries()) {
      if (matchesOrder(ro, id)) {
        const key = String(ro.orderNumber || ro.id || id).toLowerCase();
        foundByKey.set(key, normalizeDeliveryDate(ro));
      }
    }

    // B. Check static database orders
    const allDbOrders: any[] = db?.orders || [];
    for (const o of allDbOrders) {
      if (matchesOrder(o)) {
        const key = String(o.orderNumber || o.id).toLowerCase();
        if (!foundByKey.has(key)) {
          foundByKey.set(key, normalizeDeliveryDate(o));
        }
      }
    }

    if (foundByKey.size > 0) {
      const sorted = Array.from(foundByKey.values()).sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      return sendJson(res, 200, sorted);
    }

    // C. Check Firestore REST API directly if query looks like a transaction ID or document ID
    const cleanTxn = rawQuery.replace(/[^a-zA-Z0-9_\-]/g, '');
    if (cleanTxn.length >= 3) {
      try {
        const firestoreUrl = `https://firestore.googleapis.com/v1/projects/aqueous-reflector-ngmzr/databases/ai-studio-specslook-d858a67c-a520-49d4-9478-73ef0b8b48b9/documents/orders/${encodeURIComponent(cleanTxn)}`;
        const fsRes = await fetch(firestoreUrl);
        if (fsRes.ok) {
          const docData = await fsRes.json();
          if (docData && docData.fields) {
            const formatted = formatFsOrderToOrder(cleanTxn, docData.fields);
            runtimeOrders.set(cleanTxn, formatted);
            return sendJson(res, 200, [formatted]);
          }
        }
      } catch (err) {
        console.warn('Firestore REST fetch note in store-data:', err);
      }
    }

    return sendJson(res, 404, {
      error: `No matching order found for "${rawQuery}". Please check your Order Number or phone number.`
    });
  }

  // 6. ORDERS LIST & UPDATE: /api/orders (Admin-authenticated)
  if (urlPath.includes('/orders')) {
    if (req.method === 'PUT') {
      if (!verifyAdminRequest(req)) {
        return sendJson(res, 401, { error: 'Administrator authentication required to update orders.' });
      }
      const body = await parseBody(req);
      const orderId = String(body.orderId || body.id || '').trim();
      const newStatus = String(body.status || body.orderStatus || 'Processing').trim();
      const courier = String(body.courier || '').trim();
      const tracking = String(body.tracking || '').trim();
      const hasEstimatedDeliveryField = body.estimatedDeliveryDate !== undefined;
      const estimatedDeliveryDate = hasEstimatedDeliveryField
        ? String(body.estimatedDeliveryDate ?? '').trim().slice(0, 40)
        : undefined;

      if (orderId) {
        const existingLocal =
          runtimeOrders.get(orderId) ||
          (db?.orders || []).find(
            (o: any) => o.id === orderId || o.orderNumber === orderId || o.paymentTransactionId === orderId
          ) ||
          null;
        const previousStatus = String(body.previousStatus || existingLocal?.orderStatus || existingLocal?.status || '').trim();
        const existing = existingLocal || {};
        const updated = {
          ...existing,
          id: orderId,
          orderStatus: newStatus,
          courierName: courier || existing.courierName,
          trackingNumber: tracking || existing.trackingNumber,
          ...(hasEstimatedDeliveryField
            ? {
                estimatedDeliveryDate: estimatedDeliveryDate || undefined,
                hasCustomDeliveryDate: Boolean(estimatedDeliveryDate),
              }
            : {}),
          trackingUrl: tracking
            ? (courier.toLowerCase().includes('bluedart')
                ? `https://www.bluedart.com/tracking?trackNumber=${encodeURIComponent(tracking)}`
                : `https://www.google.com/search?q=${encodeURIComponent(courier + ' tracking ' + tracking)}`)
            : existing.trackingUrl,
          timeline: [
            ...(existing.timeline || []),
            {
              status: newStatus,
              timestamp: new Date().toISOString(),
              note: courier
                ? `Updated shipping: ${courier} (${tracking})`
                : hasEstimatedDeliveryField && (!previousStatus || previousStatus.toLowerCase() === newStatus.toLowerCase())
                ? (estimatedDeliveryDate
                    ? `Updated estimated delivery date to ${estimatedDeliveryDate}`
                    : 'Cleared custom estimated delivery date')
                : `Order status updated to ${newStatus}`
            }
          ]
        };
        runtimeOrders.set(orderId, updated);

        // Dispatch standalone transactional lifecycle email via Resend REST
        try {
          const prevNorm = previousStatus.toLowerCase().replace(/[\s-]+/g, '_');
          const nextNorm = newStatus.toLowerCase().replace(/[\s-]+/g, '_');
          if (!prevNorm || prevNorm !== nextNorm || nextNorm === 'shipped') {
            let custEmail = String(updated.customer?.email || '').trim();
            let ordRef = String(updated.orderNumber || orderId);
            if (!custEmail) {
              const fsRes = await fetch(`https://firestore.googleapis.com/v1/projects/aqueous-reflector-ngmzr/databases/ai-studio-specslook-d858a67c-a520-49d4-9478-73ef0b8b48b9/documents/orders/${encodeURIComponent(orderId)}`).catch(() => null);
              if (fsRes?.ok) {
                const fsData = await fsRes.json().catch(() => null);
                custEmail = fsData?.fields?.custEmail?.stringValue || '';
                ordRef = fsData?.fields?.txnid?.stringValue || ordRef;
              }
            }
            if (custEmail) {
              await sendOrderStatusMailStandalone({
                to: custEmail,
                orderNumber: ordRef,
                status: newStatus,
                courier: courier || updated.courierName,
                tracking: tracking || updated.trackingNumber,
                trackingUrl: updated.trackingUrl,
                note: body.reason || body.note,
              }).catch(() => {});
            }
          }
        } catch (emailErr) {
          console.warn('[store-data] Non-blocking email dispatch error:', emailErr);
        }
      }

      return sendJson(res, 200, {
        success: true,
        orderId,
        status: newStatus,
        courier,
        tracking,
        ...(hasEstimatedDeliveryField ? { estimatedDeliveryDate } : {}),
      });
    }

    // Merge runtime orders with seed/static orders
    const staticOrders: any[] = db?.orders || [];
    const mergedMap = new Map<string, any>();
    for (const ord of staticOrders) {
      if (ord.id) mergedMap.set(ord.id, ord);
    }
    for (const [id, ro] of runtimeOrders.entries()) {
      mergedMap.set(id, ro);
    }

    return sendJson(res, 200, Array.from(mergedMap.values()));
  }

  // 6.5 REVIEWS (GET list / filtered by productId, POST/PUT/DELETE fallback for Vercel serverless)
  if (urlPath.includes('/reviews')) {
    const allReviews: any[] = Array.isArray(db?.reviews) ? db.reviews : [];
    const prodMatch = fullUrl.match(/\/products\/([^/?#]+)\/reviews/i);
    if (req.method === 'GET') {
      let queryProdId = prodMatch ? decodeURIComponent(prodMatch[1]).trim() : '';
      if (!queryProdId) {
        const qIdx = fullUrl.indexOf('?');
        if (qIdx >= 0) {
          const sp = new URLSearchParams(fullUrl.slice(qIdx + 1));
          queryProdId = (sp.get('productId') || '').trim();
        }
      }
      if (queryProdId) {
        const productsList: any[] = Array.isArray(db?.products) ? db.products : [];
        const matchedProd = productsList.find(
          (p: any) => p.id === queryProdId || p.slug === queryProdId
        );
        const idSet = new Set<string>([queryProdId]);
        if (matchedProd) {
          if (matchedProd.id) idSet.add(matchedProd.id);
          if (matchedProd.slug) idSet.add(matchedProd.slug);
        }
        return sendJson(res, 200, allReviews.filter((r: any) => idSet.has(r.productId)));
      }
      return sendJson(res, 200, allReviews);
    }

    if (req.method === 'POST' && prodMatch) {
      const body = await parseBody(req);
      const customerName = String(body?.customerName || '').trim();
      const comment = String(body?.comment || '').trim();
      const rating = Math.min(5, Math.max(1, Number(body?.rating) || 5));
      if (!customerName || !comment) {
        return sendJson(res, 400, { error: 'Customer name, rating, and comment are required' });
      }
      const cleanPhotos = Array.isArray(body?.photos)
        ? body.photos.map((v: any) => String(v || '').trim()).filter((v: string) => v && (v.startsWith('/') || /^https?:\/\//i.test(v))).slice(0, 6)
        : undefined;
      const rawDate = String(body?.createdAt || '').trim();
      const createdAt = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
        ? rawDate
        : new Date().toISOString().split('T')[0];
      const review = {
        id: `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        productId: decodeURIComponent(prodMatch[1]).trim(),
        customerName,
        ...(body?.city ? { city: String(body.city).trim().slice(0, 80) } : {}),
        rating,
        title: String(body?.title || 'Verified Experience').trim(),
        comment,
        ...(cleanPhotos && cleanPhotos.length > 0 ? { photos: cleanPhotos } : {}),
        verifiedPurchase: body?.verifiedPurchase !== undefined ? Boolean(body.verifiedPurchase) : true,
        createdAt
      };
      return sendJson(res, 201, review);
    }

    if ((req.method === 'PUT' || req.method === 'DELETE') && !verifyAdminRequest(req)) {
      return sendJson(res, 401, { error: 'Administrator authentication required to manage reviews.' });
    }

    if (req.method === 'PUT') {
      const idMatch = fullUrl.match(/\/reviews\/([^/?#]+)/i);
      const body = await parseBody(req);
      return sendJson(res, 200, { ...body, id: idMatch ? decodeURIComponent(idMatch[1]) : body?.id, success: true });
    }

    if (req.method === 'DELETE') {
      const idMatch = fullUrl.match(/\/reviews\/([^/?#]+)/i);
      return sendJson(res, 200, { success: true, deletedId: idMatch ? decodeURIComponent(idMatch[1]) : '' });
    }
  }

  // 7. PRODUCTS (DEFAULT)
  return sendJson(res, 200, db?.products || []);
}
