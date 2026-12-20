import { BRAND_CONFIG, escapeHtml, formatINR, safeHttpUrl } from './config';
import type { EmailOrderItem, EmailOrderSnapshot } from './types';

export interface LayoutOptions {
  preheader?: string;
  badgeText?: string;
  badgeColor?: 'red' | 'green' | 'amber' | 'neutral';
  heading: string;
  subheading?: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  secondaryNote?: string;
  isAdminEmail?: boolean;
}

const BADGE_STYLES: Record<NonNullable<LayoutOptions['badgeColor']>, { bg: string; fg: string; border: string }> = {
  red: { bg: '#FEF2F2', fg: '#DC2626', border: '#FECACA' },
  green: { bg: '#ECFDF5', fg: '#047857', border: '#A7F3D0' },
  amber: { bg: '#FFFBEB', fg: '#B45309', border: '#FDE68A' },
  neutral: { bg: '#F5F5F5', fg: '#171717', border: '#E5E5E5' },
};

export function renderSpecslookEmailLayout(opts: LayoutOptions): string {
  const badge = opts.badgeText ? BADGE_STYLES[opts.badgeColor || 'red'] : null;
  const safeCtaUrl = opts.ctaUrl ? safeHttpUrl(opts.ctaUrl) : null;
  const logoUrl = safeHttpUrl(BRAND_CONFIG.logoDarkBgUrl);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>${escapeHtml(opts.heading)} | ${escapeHtml(BRAND_CONFIG.brandName)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F4F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#171717;-webkit-font-smoothing:antialiased;">
  ${opts.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(opts.preheader)}</div>` : ''}
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#F4F4F5;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:620px;background-color:#FFFFFF;border:1px solid #E5E5E5;border-top:4px solid #DC2626;border-radius:2px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background-color:#0A0A0A;padding:24px 28px;text-align:center;">
              <a href="${escapeHtml(BRAND_CONFIG.websiteUrl)}" style="text-decoration:none;display:inline-block;">
                ${logoUrl ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(BRAND_CONFIG.brandName)}" width="150" style="display:block;max-width:150px;height:auto;border:0;margin:0 auto;" />` : `<span style="color:#FFFFFF;font-size:22px;font-weight:900;letter-spacing:0.16em;">SPECSLOOK</span>`}
              </a>
              <div style="color:#A3A3A3;font-size:10px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;margin-top:8px;">
                ${opts.isAdminEmail ? 'ADMIN OPERATIONS ALERT' : escapeHtml(BRAND_CONFIG.tagline)}
              </div>
            </td>
          </tr>

          <!-- Hero Heading -->
          <tr>
            <td style="padding:28px 28px 8px 28px;">
              ${badge ? `<div style="display:inline-block;background-color:${badge.bg};color:${badge.fg};border:1px solid ${badge.border};font-size:10px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;padding:4px 10px;border-radius:2px;margin-bottom:14px;">${escapeHtml(opts.badgeText)}</div>` : ''}
              <h1 style="margin:0;color:#0A0A0A;font-size:22px;font-weight:900;letter-spacing:-0.02em;line-height:1.25;">${escapeHtml(opts.heading)}</h1>
              ${opts.subheading ? `<p style="margin:8px 0 0 0;color:#525252;font-size:14px;line-height:1.55;">${escapeHtml(opts.subheading)}</p>` : ''}
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:12px 28px 24px 28px;color:#262626;font-size:14px;line-height:1.6;">
              ${opts.bodyHtml}
              ${safeCtaUrl && opts.ctaLabel ? `
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px 0;">
                <tr>
                  <td style="background-color:#0A0A0A;border-radius:2px;">
                    <a href="${escapeHtml(safeCtaUrl)}" style="display:inline-block;padding:12px 24px;color:#FFFFFF;font-size:12px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;text-decoration:none;">
                      ${escapeHtml(opts.ctaLabel)}
                    </a>
                  </td>
                </tr>
              </table>
              ` : ''}
              ${opts.secondaryNote ? `<p style="margin:12px 0 0 0;color:#737373;font-size:12px;line-height:1.5;">${escapeHtml(opts.secondaryNote)}</p>` : ''}
            </td>
          </tr>

          <!-- Trust Strip (customer emails only) -->
          ${opts.isAdminEmail ? '' : `
          <tr>
            <td style="background-color:#FAFAFA;border-top:1px solid #E5E5E5;padding:14px 20px;text-align:center;">
              <span style="font-size:11px;font-weight:700;color:#404040;letter-spacing:0.04em;">
                ${escapeHtml(BRAND_CONFIG.returnPolicyText)} &nbsp;&bull;&nbsp; ${escapeHtml(BRAND_CONFIG.warrantyText)} &nbsp;&bull;&nbsp; 100% Genuine Eyewear
              </span>
            </td>
          </tr>
          `}

          <!-- Footer -->
          <tr>
            <td style="background-color:#0A0A0A;padding:24px 28px;color:#A3A3A3;font-size:11px;line-height:1.65;">
              <div style="color:#FFFFFF;font-weight:800;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:6px;">
                Specslook Client Concierge
              </div>
              <div>
                Email: <a href="mailto:${escapeHtml(BRAND_CONFIG.supportEmail)}" style="color:#FFFFFF;text-decoration:underline;">${escapeHtml(BRAND_CONFIG.supportEmail)}</a>
                &nbsp;|&nbsp;
                Phone / WhatsApp: <a href="${escapeHtml(BRAND_CONFIG.supportWhatsAppUrl)}" style="color:#FFFFFF;text-decoration:underline;">${escapeHtml(BRAND_CONFIG.supportPhone)}</a>
              </div>
              <div style="margin-top:4px;color:#737373;">
                ${escapeHtml(BRAND_CONFIG.address)}
              </div>
              <div style="margin-top:12px;padding-top:12px;border-top:1px solid #262626;color:#737373;font-size:10px;">
                This is an automated transactional notification from <a href="${escapeHtml(BRAND_CONFIG.websiteUrl)}" style="color:#D4D4D4;text-decoration:none;">specslook.com</a> regarding your prepaid online order.
                Specslook accepts online prepaid payments only via PayU.
                <br />&copy; ${new Date().getFullYear()} Specslook. All rights reserved.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderOrderMetaGrid(rows: Array<{ label: string; value: string; mono?: boolean }>): string {
  const validRows = rows.filter((r) => Boolean(r.value));
  if (validRows.length === 0) return '';

  return `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#FAFAFA;border:1px solid #E5E5E5;border-radius:2px;margin:16px 0;">
    ${validRows
      .map(
        (r, i) => `<tr>
      <td style="padding:10px 14px;font-size:11px;font-weight:700;color:#737373;text-transform:uppercase;letter-spacing:0.06em;border-bottom:${i === validRows.length - 1 ? '0' : '1px solid #EAEAEA'};width:42%;">${escapeHtml(r.label)}</td>
      <td style="padding:10px 14px;font-size:13px;font-weight:700;color:#0A0A0A;border-bottom:${i === validRows.length - 1 ? '0' : '1px solid #EAEAEA'};${r.mono ? "font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;" : ''}">${escapeHtml(r.value)}</td>
    </tr>`
      )
      .join('')}
  </table>`;
}

export function renderOrderItemsTable(order: EmailOrderSnapshot): string {
  const items: EmailOrderItem[] = Array.isArray(order.items) && order.items.length > 0
    ? order.items
    : [{ productName: 'Specslook Eyewear', price: order.total, quantity: 1, total: order.total }];

  const rowsHtml = items
    .map((item) => {
      const safeImg = safeHttpUrl(item.image);
      const lensLabel = item.lensAddonName || item.selectedLensType;
      const metaParts = [
        item.variantName ? `Frame: ${item.variantName}` : '',
        lensLabel ? `Lens: ${lensLabel}` : '',
        item.sku ? `SKU: ${item.sku}` : '',
      ].filter(Boolean);

      return `<tr>
        <td style="padding:12px 10px;border-bottom:1px solid #EEEEEE;vertical-align:top;width:62%;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              ${safeImg ? `<td style="width:52px;padding-right:10px;vertical-align:top;"><img src="${escapeHtml(safeImg)}" alt="${escapeHtml(item.productName)}" width="48" height="48" style="display:block;width:48px;height:48px;object-fit:contain;background:#FAFAFA;border:1px solid #E5E5E5;border-radius:2px;" /></td>` : ''}
              <td style="vertical-align:top;">
                <div style="font-size:13px;font-weight:700;color:#0A0A0A;line-height:1.35;">${escapeHtml(item.productName)}</div>
                ${metaParts.length > 0 ? `<div style="font-size:11px;color:#737373;margin-top:2px;">${escapeHtml(metaParts.join(' • '))}</div>` : ''}
                <div style="font-size:11px;color:#525252;margin-top:2px;">Qty: ${escapeHtml(item.quantity)} &times; ${escapeHtml(formatINR(item.price))}</div>
              </td>
            </tr>
          </table>
        </td>
        <td style="padding:12px 10px;border-bottom:1px solid #EEEEEE;text-align:right;vertical-align:top;font-size:13px;font-weight:700;color:#0A0A0A;white-space:nowrap;">
          ${escapeHtml(formatINR(item.total || item.price * item.quantity))}
        </td>
      </tr>`;
    })
    .join('');

  const subtotal = order.subtotal || order.total;
  const discount = Number(order.discount) || 0;
  const shipping = Number(order.shippingFee) || 0;

  return `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #E5E5E5;border-radius:2px;margin:18px 0;border-collapse:collapse;">
    <thead>
      <tr style="background-color:#0A0A0A;">
        <th align="left" style="padding:9px 10px;color:#FFFFFF;font-size:10px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;">Item</th>
        <th align="right" style="padding:9px 10px;color:#FFFFFF;font-size:10px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
      <tr style="background-color:#FAFAFA;">
        <td style="padding:8px 10px;font-size:12px;color:#525252;">Subtotal</td>
        <td style="padding:8px 10px;font-size:12px;color:#171717;font-weight:600;text-align:right;">${escapeHtml(formatINR(subtotal))}</td>
      </tr>
      ${discount > 0 ? `
      <tr style="background-color:#FAFAFA;">
        <td style="padding:6px 10px;font-size:12px;color:#047857;font-weight:600;">Discount${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ''}</td>
        <td style="padding:6px 10px;font-size:12px;color:#047857;font-weight:700;text-align:right;">-${escapeHtml(formatINR(discount))}</td>
      </tr>` : ''}
      <tr style="background-color:#FAFAFA;">
        <td style="padding:6px 10px;font-size:12px;color:#525252;">Insured Express Shipping</td>
        <td style="padding:6px 10px;font-size:12px;color:${shipping === 0 ? '#047857' : '#171717'};font-weight:600;text-align:right;">${shipping === 0 ? 'FREE' : escapeHtml(formatINR(shipping))}</td>
      </tr>
      <tr style="background-color:#FFFFFF;border-top:2px solid #0A0A0A;">
        <td style="padding:12px 10px;font-size:13px;font-weight:900;color:#0A0A0A;text-transform:uppercase;letter-spacing:0.04em;">Total</td>
        <td style="padding:12px 10px;font-size:15px;font-weight:900;color:#DC2626;text-align:right;">${escapeHtml(formatINR(order.total))}</td>
      </tr>
    </tbody>
  </table>`;
}

export function renderShippingBlock(order: EmailOrderSnapshot): string {
  const lines = [
    order.customerName,
    order.shippingAddress || '',
    [order.city, order.state, order.pinCode].filter(Boolean).join(', '),
    order.customerPhone ? `Phone: ${order.customerPhone}` : '',
    order.customerEmail ? `Email: ${order.customerEmail}` : '',
  ].filter((l) => l.trim().length > 0);

  if (lines.length === 0) return '';

  return `<div style="margin:14px 0;padding:14px;background-color:#FAFAFA;border-left:3px solid #DC2626;border-top:1px solid #EAEAEA;border-right:1px solid #EAEAEA;border-bottom:1px solid #EAEAEA;">
    <div style="font-size:10px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#737373;margin-bottom:6px;">Shipping Details</div>
    <div style="font-size:13px;color:#171717;line-height:1.55;">${lines.map((l) => escapeHtml(l)).join('<br />')}</div>
  </div>`;
}

export function formatOrderSummaryText(order: EmailOrderSnapshot): string {
  const items = (order.items || []).map(
    (it) => `- ${it.quantity}x ${it.productName}${it.selectedLensType ? ` (${it.selectedLensType})` : ''} — ${formatINR(it.total || it.price * it.quantity)}`
  );
  const lines = [
    `Order ID: ${order.orderNumber || order.id}`,
    order.transactionId ? `Transaction Ref: ${order.transactionId}` : '',
    `Payment Method: Online Prepaid (PayU)`,
    `Payment Status: ${order.paymentStatus}`,
    `Order Status: ${order.orderStatus}`,
    '',
    'Items:',
    ...items,
    '',
    `Subtotal: ${formatINR(order.subtotal || order.total)}`,
    order.discount > 0 ? `Discount${order.couponCode ? ` (${order.couponCode})` : ''}: -${formatINR(order.discount)}` : '',
    `Shipping: ${order.shippingFee === 0 ? 'FREE' : formatINR(order.shippingFee)}`,
    `Total: ${formatINR(order.total)}`,
  ];

  if (order.shippingAddress || order.city) {
    lines.push(
      '',
      'Shipping Address:',
      order.customerName,
      order.shippingAddress || '',
      [order.city, order.state, order.pinCode].filter(Boolean).join(', '),
      order.customerPhone ? `Phone: ${order.customerPhone}` : ''
    );
  }

  return lines.filter((l) => l !== undefined && l !== null).join('\n');
}

export function renderPlainTextFooter(): string {
  return [
    '',
    '----------------------------------------',
    'Specslook Client Concierge',
    `Email: ${BRAND_CONFIG.supportEmail}`,
    `Phone / WhatsApp: ${BRAND_CONFIG.supportPhone}`,
    BRAND_CONFIG.address,
    `${BRAND_CONFIG.returnPolicyText} | ${BRAND_CONFIG.warrantyText}`,
    'Online Prepaid Payments Only (PayU).',
    `© ${new Date().getFullYear()} Specslook (https://www.specslook.com)`,
  ].join('\n');
}
