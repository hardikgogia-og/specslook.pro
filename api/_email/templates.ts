import { BRAND_CONFIG, escapeHtml, formatINR, formatOrderDate, resolveCourierTrackingUrl } from './config';
import {
  formatOrderSummaryText,
  renderOrderItemsTable,
  renderOrderMetaGrid,
  renderPlainTextFooter,
  renderShippingBlock,
  renderSpecslookEmailLayout,
} from './layout';
import type { EmailOrderSnapshot, EmailTemplateOutput, RefundDetails, SupportInquiryPayload } from './types';

function firstNameOf(fullName?: string): string {
  const cleaned = String(fullName || '').trim();
  if (!cleaned) return 'Valued Customer';
  return cleaned.split(/\s+/)[0] || 'Valued Customer';
}

function orderRef(order: EmailOrderSnapshot): string {
  return order.orderNumber || order.id || 'N/A';
}

// =========================================================================
// CUSTOMER TEMPLATES — ORDER & PAYMENT
// =========================================================================

export function buildOrderConfirmationTemplate(order: EmailOrderSnapshot): EmailTemplateOutput {
  const ref = orderRef(order);
  const dateStr = formatOrderDate(order.createdAt);
  const txnRef = order.mihpayid || order.transactionId || '';

  const html = renderSpecslookEmailLayout({
    preheader: `Your Specslook order ${ref} is confirmed and paid online.`,
    badgeText: 'Order Confirmed',
    badgeColor: 'green',
    heading: `Thank You for Your Order, ${firstNameOf(order.customerName)}`,
    subheading: `Your online prepaid payment has been verified and your eyewear order ${ref} is now confirmed with our optical lab.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Order Date', value: dateStr },
        { label: 'Payment Method', value: `Online Prepaid (PayU${order.paymentMode ? ` • ${order.paymentMode}` : ''})` },
        { label: 'Payment Status', value: 'Paid & Verified' },
        { label: 'Transaction Ref', value: txnRef, mono: true },
        { label: 'Estimated Delivery', value: order.estimatedDeliveryDate || '3–5 Business Days after lens crafting' },
      ])}
      ${renderOrderItemsTable(order)}
      ${renderShippingBlock(order)}
      <p style="margin:14px 0 0 0;font-size:13px;color:#525252;">
        If your order includes prescription lenses, you can submit or verify your power anytime from the order confirmation page or contact our optometrist concierge on WhatsApp at <strong>${escapeHtml(BRAND_CONFIG.supportPhone)}</strong>.
      </p>
    `,
    ctaLabel: 'Track Your Order',
    ctaUrl: BRAND_CONFIG.trackingUrl,
    secondaryNote: `Save order number ${ref} for live tracking updates.`,
  });

  const text = [
    `ORDER CONFIRMED — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    'Your online prepaid payment has been verified and your Specslook order is confirmed.',
    '',
    `Order Date: ${dateStr}`,
    formatOrderSummaryText(order),
    '',
    `Track your order: ${BRAND_CONFIG.trackingUrl}`,
    renderPlainTextFooter(),
  ].join('\n');

  return { subject: `Order Confirmed: ${ref} | Specslook`, html, text };
}

export function buildPaymentSuccessTemplate(order: EmailOrderSnapshot): EmailTemplateOutput {
  const ref = orderRef(order);
  const txnRef = order.mihpayid || order.transactionId || ref;

  const html = renderSpecslookEmailLayout({
    preheader: `Payment of ${formatINR(order.total)} received for order ${ref}.`,
    badgeText: 'Payment Verified',
    badgeColor: 'green',
    heading: 'Payment Successful',
    subheading: `We have verified your online payment of ${formatINR(order.total)} via PayU for order ${ref}.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Amount Paid', value: formatINR(order.total) },
        { label: 'Transaction Reference', value: txnRef, mono: true },
        { label: 'Payment Gateway', value: `PayU${order.paymentMode ? ` (${order.paymentMode})` : ''}` },
        { label: 'Payment Date', value: formatOrderDate(new Date().toISOString()) },
        { label: 'Status', value: 'Verified & Paid' },
      ])}
      ${renderOrderItemsTable(order)}
      <p style="margin:12px 0 0 0;font-size:13px;color:#525252;">
        No further payment action is needed. Our team will notify you as soon as your order enters crafting and ships.
      </p>
    `,
    ctaLabel: 'View Order Status',
    ctaUrl: BRAND_CONFIG.trackingUrl,
  });

  const text = [
    `PAYMENT SUCCESSFUL — ${formatINR(order.total)}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `Your online PayU payment for order ${ref} has been verified.`,
    `Amount Paid: ${formatINR(order.total)}`,
    `Transaction Ref: ${txnRef}`,
    '',
    formatOrderSummaryText(order),
    '',
    `Track your order: ${BRAND_CONFIG.trackingUrl}`,
    renderPlainTextFooter(),
  ].join('\n');

  return { subject: `Payment Received (${formatINR(order.total)}) — Order ${ref}`, html, text };
}

export function buildPaymentFailedTemplate(order: EmailOrderSnapshot, reason?: string): EmailTemplateOutput {
  const ref = orderRef(order);
  const txnRef = order.mihpayid || order.transactionId || '';

  const html = renderSpecslookEmailLayout({
    preheader: `Payment was unsuccessful for order ${ref}. You can retry safely on Specslook.`,
    badgeText: 'Payment Unsuccessful',
    badgeColor: 'red',
    heading: 'We Could Not Complete Your Payment',
    subheading: `Your online payment attempt via PayU for order ${ref} was not completed.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Reference', value: ref, mono: true },
        { label: 'Amount', value: formatINR(order.total) },
        { label: 'Transaction Ref', value: txnRef, mono: true },
        { label: 'Payment Status', value: 'Failed / Not Captured' },
        { label: 'Details', value: reason || 'Transaction was cancelled or declined by the bank/gateway.' },
      ])}
      <p style="font-size:13px;color:#404040;">
        Your order has <strong>not</strong> been charged. If an amount was temporarily debited from your bank or UPI app, it is typically auto-reversed by your bank within 3–5 business days.
      </p>
      <p style="font-size:13px;color:#404040;">
        To complete your purchase, please return to our checkout page and place your online prepaid order again securely via PayU.
      </p>
    `,
    ctaLabel: 'Return to Checkout',
    ctaUrl: BRAND_CONFIG.checkoutUrl,
    secondaryNote: `Need assistance? Call or WhatsApp ${BRAND_CONFIG.supportPhone} or reply to ${BRAND_CONFIG.supportEmail}.`,
  });

  const text = [
    `PAYMENT UNSUCCESSFUL — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `Your PayU payment attempt for order ${ref} (${formatINR(order.total)}) was not completed.`,
    reason ? `Reason: ${reason}` : '',
    txnRef ? `Transaction Ref: ${txnRef}` : '',
    '',
    'If any amount was debited, your bank normally reverses it within 3-5 business days.',
    `Retry securely at checkout: ${BRAND_CONFIG.checkoutUrl}`,
    renderPlainTextFooter(),
  ].filter(Boolean).join('\n');

  return { subject: `Payment Unsuccessful — Order ${ref} | Specslook`, html, text };
}

export function buildPaymentPendingTemplate(order: EmailOrderSnapshot): EmailTemplateOutput {
  const ref = orderRef(order);
  const txnRef = order.mihpayid || order.transactionId || '';

  const html = renderSpecslookEmailLayout({
    preheader: `Payment verification is in progress for order ${ref}. Please do not pay again.`,
    badgeText: 'Verification Pending',
    badgeColor: 'amber',
    heading: 'Payment Verification In Progress',
    subheading: `We are awaiting final confirmation from PayU for your payment on order ${ref}.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Reference', value: ref, mono: true },
        { label: 'Amount', value: formatINR(order.total) },
        { label: 'Transaction Ref', value: txnRef, mono: true },
        { label: 'Payment Status', value: 'Pending Verification' },
      ])}
      <div style="margin:16px 0;padding:14px;background-color:#FFFBEB;border-left:3px solid #D97706;border-top:1px solid #FDE68A;border-right:1px solid #FDE68A;border-bottom:1px solid #FDE68A;font-size:13px;color:#78350F;">
        <strong>Please do not make another payment right now.</strong> We are checking your transaction with PayU and will send an official confirmation email as soon as verification completes.
      </div>
    `,
    ctaLabel: 'Check Order Status',
    ctaUrl: BRAND_CONFIG.trackingUrl,
  });

  const text = [
    `PAYMENT VERIFICATION PENDING — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `We are awaiting final confirmation from PayU for your payment of ${formatINR(order.total)}.`,
    txnRef ? `Transaction Ref: ${txnRef}` : '',
    '',
    'IMPORTANT: Please do NOT make another payment until this status is confirmed.',
    `Check status: ${BRAND_CONFIG.trackingUrl}`,
    renderPlainTextFooter(),
  ].filter(Boolean).join('\n');

  return { subject: `Payment Pending Verification — Order ${ref} | Specslook`, html, text };
}

export function buildPaymentRetrySuccessTemplate(order: EmailOrderSnapshot): EmailTemplateOutput {
  const ref = orderRef(order);
  const txnRef = order.mihpayid || order.transactionId || ref;

  const html = renderSpecslookEmailLayout({
    preheader: `Your retried payment for order ${ref} succeeded and is verified.`,
    badgeText: 'Retry Successful',
    badgeColor: 'green',
    heading: 'Payment Retry Confirmed',
    subheading: `Good news, ${firstNameOf(order.customerName)} — your updated PayU payment for order ${ref} has been verified.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Amount Paid', value: formatINR(order.total) },
        { label: 'Transaction Ref', value: txnRef, mono: true },
        { label: 'Payment Status', value: 'Paid & Verified' },
      ])}
      ${renderOrderItemsTable(order)}
      ${renderShippingBlock(order)}
    `,
    ctaLabel: 'Track Your Order',
    ctaUrl: BRAND_CONFIG.trackingUrl,
  });

  const text = [
    `PAYMENT RETRY SUCCESSFUL — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `Your retried payment of ${formatINR(order.total)} for order ${ref} has been verified via PayU.`,
    formatOrderSummaryText(order),
    '',
    `Track your order: ${BRAND_CONFIG.trackingUrl}`,
    renderPlainTextFooter(),
  ].join('\n');

  return { subject: `Payment Retry Successful — Order ${ref} | Specslook`, html, text };
}

export function buildDelayedOrderConfirmationTemplate(order: EmailOrderSnapshot): EmailTemplateOutput {
  const ref = orderRef(order);
  const txnRef = order.mihpayid || order.transactionId || ref;

  const html = renderSpecslookEmailLayout({
    preheader: `Delayed payment verification completed — order ${ref} is now confirmed.`,
    badgeText: 'Payment Verified & Order Confirmed',
    badgeColor: 'green',
    heading: 'Your Order Is Now Confirmed',
    subheading: `Thank you for your patience, ${firstNameOf(order.customerName)}. PayU has confirmed your payment and we have locked in your order ${ref}.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Amount Paid', value: formatINR(order.total) },
        { label: 'Transaction Ref', value: txnRef, mono: true },
        { label: 'Payment Status', value: 'Verified (Delayed Confirmation)' },
      ])}
      ${renderOrderItemsTable(order)}
      ${renderShippingBlock(order)}
    `,
    ctaLabel: 'Track Your Order',
    ctaUrl: BRAND_CONFIG.trackingUrl,
  });

  const text = [
    `ORDER CONFIRMED (PAYMENT VERIFIED) — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    'Thank you for your patience. Your previously pending PayU payment has now been verified and your order is confirmed.',
    formatOrderSummaryText(order),
    '',
    `Track your order: ${BRAND_CONFIG.trackingUrl}`,
    renderPlainTextFooter(),
  ].join('\n');

  return { subject: `Order Confirmed After Payment Verification: ${ref} | Specslook`, html, text };
}

// =========================================================================
// CUSTOMER TEMPLATES — FULFILLMENT & SHIPPING
// =========================================================================

export function buildOrderProcessingTemplate(order: EmailOrderSnapshot, note?: string): EmailTemplateOutput {
  const ref = orderRef(order);
  const html = renderSpecslookEmailLayout({
    preheader: `Your Specslook eyewear order ${ref} is now being crafted in our optical lab.`,
    badgeText: 'In Processing',
    badgeColor: 'neutral',
    heading: 'Your Order Is Being Crafted',
    subheading: `Our optical specialists have started processing order ${ref}.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Current Stage', value: 'Processing / Optical Lab Fitting' },
        ...(note ? [{ label: 'Update Note', value: note }] : []),
      ])}
      ${renderOrderItemsTable(order)}
      <p style="font-size:13px;color:#525252;">
        Each pair undergoes precision lens surfacing, alignment inspection, and quality certification before dispatch. We will send tracking details as soon as it ships.
      </p>
    `,
    ctaLabel: 'Track Order Progress',
    ctaUrl: BRAND_CONFIG.trackingUrl,
  });

  const text = [
    `ORDER PROCESSING — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `Your Specslook order ${ref} is now being processed by our optical lab.`,
    note ? `Note: ${note}` : '',
    '',
    `Track your order: ${BRAND_CONFIG.trackingUrl}`,
    renderPlainTextFooter(),
  ].filter(Boolean).join('\n');

  return { subject: `Your Order ${ref} Is Being Processed | Specslook`, html, text };
}

export function buildOrderPackedTemplate(order: EmailOrderSnapshot, note?: string): EmailTemplateOutput {
  const ref = orderRef(order);
  const html = renderSpecslookEmailLayout({
    preheader: `Order ${ref} is packed and ready for courier pickup.`,
    badgeText: 'Packed & Ready',
    badgeColor: 'neutral',
    heading: 'Your Order Is Packed',
    subheading: `Order ${ref} has passed our final quality check and is packed in its protective Specslook hardshell case.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Status', value: 'Packed — Ready for Dispatch' },
        ...(note ? [{ label: 'Note', value: note }] : []),
      ])}
      ${renderOrderItemsTable(order)}
    `,
    ctaLabel: 'Track Shipment',
    ctaUrl: BRAND_CONFIG.trackingUrl,
  });

  const text = [
    `ORDER PACKED — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `Your Specslook order ${ref} has passed quality inspection and is packed for dispatch.`,
    note ? `Note: ${note}` : '',
    `Track status: ${BRAND_CONFIG.trackingUrl}`,
    renderPlainTextFooter(),
  ].filter(Boolean).join('\n');

  return { subject: `Order ${ref} Is Packed & Ready for Dispatch | Specslook`, html, text };
}

export function buildOrderShippedTemplate(order: EmailOrderSnapshot, note?: string): EmailTemplateOutput {
  const ref = orderRef(order);
  const courier = order.courierName || 'Express Courier Partner';
  const trackingNumber = order.trackingNumber || '';
  const trackingUrl = resolveCourierTrackingUrl(courier, trackingNumber, order.trackingUrl) || BRAND_CONFIG.trackingUrl;

  const html = renderSpecslookEmailLayout({
    preheader: `Order ${ref} has shipped via ${courier}${trackingNumber ? ` (AWB: ${trackingNumber})` : ''}.`,
    badgeText: 'Shipped',
    badgeColor: 'green',
    heading: 'Your Eyewear Is On the Way',
    subheading: `Order ${ref} has been dispatched with ${courier}.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Courier Partner', value: courier },
        ...(trackingNumber ? [{ label: 'Tracking Number (AWB)', value: trackingNumber, mono: true }] : []),
        ...(order.estimatedDeliveryDate ? [{ label: 'Estimated Delivery', value: order.estimatedDeliveryDate }] : []),
        ...(note ? [{ label: 'Dispatch Note', value: note }] : []),
      ])}
      ${renderOrderItemsTable(order)}
      ${renderShippingBlock(order)}
    `,
    ctaLabel: trackingNumber ? 'Track Live Shipment' : 'View Order Tracking',
    ctaUrl: trackingUrl,
    secondaryNote: 'Courier tracking scans typically activate within a few hours of pickup.',
  });

  const text = [
    `ORDER SHIPPED — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `Your Specslook order ${ref} has been dispatched via ${courier}.`,
    trackingNumber ? `Tracking Number: ${trackingNumber}` : '',
    `Track Shipment: ${trackingUrl}`,
    '',
    formatOrderSummaryText(order),
    renderPlainTextFooter(),
  ].filter(Boolean).join('\n');

  return { subject: `Shipped: Order ${ref} via ${courier} | Specslook`, html, text };
}

export function buildOutForDeliveryTemplate(order: EmailOrderSnapshot, note?: string): EmailTemplateOutput {
  const ref = orderRef(order);
  const courier = order.courierName || 'our courier partner';
  const trackingUrl = resolveCourierTrackingUrl(order.courierName, order.trackingNumber, order.trackingUrl) || BRAND_CONFIG.trackingUrl;

  const html = renderSpecslookEmailLayout({
    preheader: `Order ${ref} is out for delivery today.`,
    badgeText: 'Out for Delivery',
    badgeColor: 'green',
    heading: 'Arriving Today',
    subheading: `Your Specslook order ${ref} is out for delivery with ${courier}.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Courier', value: order.courierName || 'Express Courier' },
        ...(order.trackingNumber ? [{ label: 'Tracking Number', value: order.trackingNumber, mono: true }] : []),
        ...(note ? [{ label: 'Delivery Note', value: note }] : []),
      ])}
      <p style="font-size:13px;color:#404040;">
        Please keep your phone reachable so the delivery partner can hand over your insured parcel smoothly. Since your order is already prepaid online, no payment is required at delivery.
      </p>
    `,
    ctaLabel: 'Track Delivery',
    ctaUrl: trackingUrl,
  });

  const text = [
    `OUT FOR DELIVERY — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `Your prepaid Specslook order ${ref} is out for delivery today with ${courier}.`,
    order.trackingNumber ? `Tracking Number: ${order.trackingNumber}` : '',
    `Track: ${trackingUrl}`,
    renderPlainTextFooter(),
  ].filter(Boolean).join('\n');

  return { subject: `Out for Delivery Today: Order ${ref} | Specslook`, html, text };
}

export function buildOrderDeliveredTemplate(order: EmailOrderSnapshot): EmailTemplateOutput {
  const ref = orderRef(order);
  const html = renderSpecslookEmailLayout({
    preheader: `Order ${ref} has been delivered. Enjoy your Specslook eyewear!`,
    badgeText: 'Delivered',
    badgeColor: 'green',
    heading: 'Your Order Has Been Delivered',
    subheading: `We hope you love your new Specslook eyewear from order ${ref}.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Status', value: 'Delivered' },
        ...(order.courierName ? [{ label: 'Delivered By', value: order.courierName }] : []),
        ...(order.trackingNumber ? [{ label: 'Tracking Number', value: order.trackingNumber, mono: true }] : []),
      ])}
      ${renderOrderItemsTable(order)}
      <p style="font-size:13px;color:#404040;">
        Your eyewear is protected by our <strong>${escapeHtml(BRAND_CONFIG.returnPolicyText)}</strong> and <strong>${escapeHtml(BRAND_CONFIG.warrantyText)}</strong>. If the fit or prescription needs adjustment, reach out to our concierge right away.
      </p>
    `,
    ctaLabel: 'Visit Specslook',
    ctaUrl: BRAND_CONFIG.websiteUrl,
  });

  const text = [
    `ORDER DELIVERED — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `Your Specslook order ${ref} has been delivered.`,
    `Protected by our ${BRAND_CONFIG.returnPolicyText} and ${BRAND_CONFIG.warrantyText}.`,
    '',
    formatOrderSummaryText(order),
    renderPlainTextFooter(),
  ].join('\n');

  return { subject: `Delivered: Order ${ref} | Specslook`, html, text };
}

export function buildOrderDelayedTemplate(order: EmailOrderSnapshot, reason?: string): EmailTemplateOutput {
  const ref = orderRef(order);
  const html = renderSpecslookEmailLayout({
    preheader: `Delivery update: Order ${ref} has experienced a slight delay.`,
    badgeText: 'Delivery Delay',
    badgeColor: 'amber',
    heading: 'Update on Your Delivery Timeline',
    subheading: `We sincerely apologize — order ${ref} is taking slightly longer than originally estimated.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Updated Estimate', value: order.estimatedDeliveryDate || 'We will update you shortly' },
        { label: 'Reason', value: reason || 'Courier transit or optical lab quality check delay.' },
      ])}
      <p style="font-size:13px;color:#404040;">
        Our logistics team is actively monitoring your shipment to ensure it reaches you safely and as soon as possible.
      </p>
    `,
    ctaLabel: 'Track Your Order',
    ctaUrl: resolveCourierTrackingUrl(order.courierName, order.trackingNumber, order.trackingUrl) || BRAND_CONFIG.trackingUrl,
  });

  const text = [
    `DELIVERY DELAY UPDATE — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `Your order ${ref} is experiencing a delay.`,
    reason ? `Reason: ${reason}` : '',
    `Track latest status: ${BRAND_CONFIG.trackingUrl}`,
    renderPlainTextFooter(),
  ].filter(Boolean).join('\n');

  return { subject: `Delivery Update for Order ${ref} | Specslook`, html, text };
}

export function buildOrderOnHoldTemplate(order: EmailOrderSnapshot, reason?: string): EmailTemplateOutput {
  const ref = orderRef(order);
  const html = renderSpecslookEmailLayout({
    preheader: `Action may be needed: Order ${ref} is currently on hold.`,
    badgeText: 'Order On Hold',
    badgeColor: 'amber',
    heading: 'Your Order Is Temporarily On Hold',
    subheading: `We have paused processing on order ${ref} so our team can verify an important detail.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Status', value: 'On Hold' },
        { label: 'Explanation', value: reason || 'Verification required for prescription power or delivery address.' },
      ])}
      <p style="font-size:13px;color:#404040;">
        Please reply to this email or contact us on WhatsApp at <strong>${escapeHtml(BRAND_CONFIG.supportPhone)}</strong> with your order number so we can resume crafting right away.
      </p>
    `,
    ctaLabel: 'Contact Support on WhatsApp',
    ctaUrl: BRAND_CONFIG.supportWhatsAppUrl,
  });

  const text = [
    `ORDER ON HOLD — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `Order ${ref} is temporarily on hold.`,
    `Explanation: ${reason || 'Verification required for prescription or delivery details.'}`,
    `Please contact us at ${BRAND_CONFIG.supportPhone} or ${BRAND_CONFIG.supportEmail}.`,
    renderPlainTextFooter(),
  ].join('\n');

  return { subject: `Order ${ref} Is On Hold | Specslook`, html, text };
}

// =========================================================================
// CUSTOMER TEMPLATES — CANCELLATION & REFUNDS
// =========================================================================

export function buildCancellationRequestTemplate(order: EmailOrderSnapshot, reason?: string): EmailTemplateOutput {
  const ref = orderRef(order);
  const html = renderSpecslookEmailLayout({
    preheader: `We received your cancellation request for order ${ref}.`,
    badgeText: 'Cancellation Request Received',
    badgeColor: 'amber',
    heading: 'Cancellation Request Received',
    subheading: `Our team has received your request to cancel order ${ref}.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Order Total', value: formatINR(order.total) },
        ...(reason ? [{ label: 'Reason Provided', value: reason }] : []),
      ])}
      <p style="font-size:13px;color:#404040;">
        We are reviewing the fulfillment stage of your order and will confirm the cancellation and refund eligibility shortly.
      </p>
    `,
    ctaLabel: 'Check Order Status',
    ctaUrl: BRAND_CONFIG.trackingUrl,
  });

  const text = [
    `CANCELLATION REQUEST RECEIVED — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `We have received your cancellation request for order ${ref}.`,
    reason ? `Reason: ${reason}` : '',
    'Our team will review it and confirm the next steps shortly.',
    renderPlainTextFooter(),
  ].filter(Boolean).join('\n');

  return { subject: `Cancellation Request Received — Order ${ref} | Specslook`, html, text };
}

export function buildOrderCancelledTemplate(order: EmailOrderSnapshot, reason?: string): EmailTemplateOutput {
  const ref = orderRef(order);
  const wasPaid = order.paymentStatus.toLowerCase() === 'paid';

  const html = renderSpecslookEmailLayout({
    preheader: `Order ${ref} has been cancelled.`,
    badgeText: 'Order Cancelled',
    badgeColor: 'red',
    heading: 'Your Order Has Been Cancelled',
    subheading: `Order ${ref} has been cancelled as confirmed by our team.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Order Total', value: formatINR(order.total) },
        { label: 'Status', value: 'Cancelled' },
        ...(reason ? [{ label: 'Reason', value: reason }] : []),
      ])}
      ${wasPaid
        ? `<p style="font-size:13px;color:#404040;">Because your order was prepaid online via PayU, any eligible refund will be initiated to your original payment source. Once processed by PayU, banks typically credit refunds within 5–7 business days. You will receive a separate email when the refund is initiated and confirmed.</p>`
        : `<p style="font-size:13px;color:#404040;">No successful payment capture was recorded for this order. If any amount was debited temporarily, your bank normally reverses it automatically.</p>`}
    `,
    ctaLabel: 'Browse Specslook',
    ctaUrl: BRAND_CONFIG.websiteUrl,
  });

  const text = [
    `ORDER CANCELLED — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `Your Specslook order ${ref} has been cancelled.`,
    reason ? `Reason: ${reason}` : '',
    wasPaid
      ? 'Eligible refunds for prepaid PayU orders are issued back to the original payment method (typically 5-7 business days after initiation).'
      : 'No captured payment was recorded for this order.',
    renderPlainTextFooter(),
  ].filter(Boolean).join('\n');

  return { subject: `Order Cancelled: ${ref} | Specslook`, html, text };
}

export function buildRefundInitiatedTemplate(order: EmailOrderSnapshot, refund: RefundDetails): EmailTemplateOutput {
  const ref = orderRef(order);
  const amount = refund.refundAmount ?? order.total;

  const html = renderSpecslookEmailLayout({
    preheader: `Refund of ${formatINR(amount)} initiated for order ${ref}.`,
    badgeText: 'Refund Initiated',
    badgeColor: 'amber',
    heading: 'Your Refund Has Been Initiated',
    subheading: `We have initiated a refund for your prepaid order ${ref}.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Refund Amount', value: formatINR(amount) },
        ...(refund.refundReference ? [{ label: 'Refund Reference', value: refund.refundReference, mono: true }] : []),
        ...(refund.reason ? [{ label: 'Reason', value: refund.reason }] : []),
        { label: 'Expected Credit', value: refund.expectedTimeline || '5–7 business days via original payment source' },
      ])}
      <p style="font-size:13px;color:#404040;">
        We will send you a confirmation email once PayU confirms final completion of the refund.
      </p>
    `,
  });

  const text = [
    `REFUND INITIATED — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `A refund of ${formatINR(amount)} has been initiated for order ${ref}.`,
    refund.refundReference ? `Refund Ref: ${refund.refundReference}` : '',
    refund.reason ? `Reason: ${refund.reason}` : '',
    `Expected timeline: ${refund.expectedTimeline || '5-7 business days to original payment source.'}`,
    renderPlainTextFooter(),
  ].filter(Boolean).join('\n');

  return { subject: `Refund Initiated (${formatINR(amount)}) — Order ${ref} | Specslook`, html, text };
}

export function buildRefundProcessedTemplate(order: EmailOrderSnapshot, refund: RefundDetails): EmailTemplateOutput {
  const ref = orderRef(order);
  const amount = refund.refundAmount ?? order.total;

  const html = renderSpecslookEmailLayout({
    preheader: `Refund of ${formatINR(amount)} confirmed for order ${ref}.`,
    badgeText: 'Refund Processed',
    badgeColor: 'green',
    heading: 'Refund Confirmed',
    subheading: `PayU has confirmed processing of your refund for order ${ref}.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Refunded Amount', value: formatINR(amount) },
        ...(refund.refundReference ? [{ label: 'Refund Reference', value: refund.refundReference, mono: true }] : []),
        { label: 'Status', value: 'Refund Processed' },
      ])}
      <p style="font-size:13px;color:#404040;">
        Depending on your bank or card issuer, it may take 2–5 additional working days to reflect in your statement.
      </p>
    `,
  });

  const text = [
    `REFUND PROCESSED — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `Your refund of ${formatINR(amount)} for order ${ref} has been confirmed.`,
    refund.refundReference ? `Refund Ref: ${refund.refundReference}` : '',
    'Please allow 2-5 working days for your bank to post the credit.',
    renderPlainTextFooter(),
  ].filter(Boolean).join('\n');

  return { subject: `Refund Processed (${formatINR(amount)}) — Order ${ref} | Specslook`, html, text };
}

export function buildRefundFailedTemplate(order: EmailOrderSnapshot, refund: RefundDetails): EmailTemplateOutput {
  const ref = orderRef(order);
  const amount = refund.refundAmount ?? order.total;

  const html = renderSpecslookEmailLayout({
    preheader: `Update on your refund attempt for order ${ref}.`,
    badgeText: 'Refund Issue',
    badgeColor: 'red',
    heading: 'We Encountered a Refund Issue',
    subheading: `The refund attempt of ${formatINR(amount)} for order ${ref} could not be completed automatically.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Refund Amount', value: formatINR(amount) },
        ...(refund.refundReference ? [{ label: 'Refund Reference', value: refund.refundReference, mono: true }] : []),
        { label: 'Details', value: refund.reason || 'Payment gateway reported a temporary or bank-side failure.' },
      ])}
      <p style="font-size:13px;color:#404040;">
        Our finance team has already been alerted and will resolve this manually to ensure your refund reaches you securely. No action is needed from you right now.
      </p>
    `,
    ctaLabel: 'Contact Concierge',
    ctaUrl: BRAND_CONFIG.supportWhatsAppUrl,
  });

  const text = [
    `REFUND ISSUE — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `The refund of ${formatINR(amount)} for order ${ref} could not be completed automatically.`,
    refund.reason ? `Details: ${refund.reason}` : '',
    'Our admin team has been alerted and will follow up directly.',
    renderPlainTextFooter(),
  ].filter(Boolean).join('\n');

  return { subject: `Important Refund Update — Order ${ref} | Specslook`, html, text };
}

export function buildPartialRefundTemplate(order: EmailOrderSnapshot, refund: RefundDetails): EmailTemplateOutput {
  const ref = orderRef(order);
  const refunded = refund.refundAmount ?? 0;
  const remaining = refund.remainingAmount ?? Math.max(0, order.total - refunded);

  const html = renderSpecslookEmailLayout({
    preheader: `A partial refund of ${formatINR(refunded)} has been issued for order ${ref}.`,
    badgeText: 'Partial Refund',
    badgeColor: 'amber',
    heading: 'Partial Refund Issued',
    subheading: `A partial refund has been processed for your order ${ref}.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Original Order Total', value: formatINR(order.total) },
        { label: 'Refunded Amount', value: formatINR(refunded) },
        { label: 'Remaining Amount', value: formatINR(remaining) },
        ...(refund.refundReference ? [{ label: 'Refund Reference', value: refund.refundReference, mono: true }] : []),
        ...(refund.reason ? [{ label: 'Reason', value: refund.reason }] : []),
      ])}
      <p style="font-size:13px;color:#404040;">
        The refunded amount will reflect in your original payment account within 5–7 business days.
      </p>
    `,
  });

  const text = [
    `PARTIAL REFUND — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `Original Order Total: ${formatINR(order.total)}`,
    `Refunded Amount: ${formatINR(refunded)}`,
    `Remaining Amount: ${formatINR(remaining)}`,
    refund.refundReference ? `Refund Ref: ${refund.refundReference}` : '',
    refund.reason ? `Reason: ${refund.reason}` : '',
    renderPlainTextFooter(),
  ].filter(Boolean).join('\n');

  return { subject: `Partial Refund (${formatINR(refunded)}) — Order ${ref} | Specslook`, html, text };
}

export function buildRefundDelayTemplate(order: EmailOrderSnapshot, refund: RefundDetails): EmailTemplateOutput {
  const ref = orderRef(order);
  const amount = refund.refundAmount ?? order.total;

  const html = renderSpecslookEmailLayout({
    preheader: `Update: Your refund for order ${ref} is delayed by banking/gateway processing.`,
    badgeText: 'Refund Delayed',
    badgeColor: 'amber',
    heading: 'Update on Your Refund Timeline',
    subheading: `Your refund of ${formatINR(amount)} for order ${ref} is taking longer than expected.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Refund Amount', value: formatINR(amount) },
        ...(refund.refundReference ? [{ label: 'Refund Reference', value: refund.refundReference, mono: true }] : []),
        { label: 'Details', value: refund.reason || 'Awaiting settlement clearance from banking partner / PayU.' },
        ...(refund.expectedTimeline ? [{ label: 'Updated Timeline', value: refund.expectedTimeline }] : []),
      ])}
      <p style="font-size:13px;color:#404040;">
        We are actively tracking this refund with PayU and will confirm the moment it settles.
      </p>
    `,
  });

  const text = [
    `REFUND DELAY UPDATE — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `Your refund of ${formatINR(amount)} for order ${ref} is experiencing a delay.`,
    refund.reason ? `Details: ${refund.reason}` : '',
    renderPlainTextFooter(),
  ].filter(Boolean).join('\n');

  return { subject: `Refund Delay Update — Order ${ref} | Specslook`, html, text };
}

// =========================================================================
// CUSTOMER TEMPLATES — OTHER
// =========================================================================

export function buildSupportAcknowledgementTemplate(inquiry: SupportInquiryPayload): EmailTemplateOutput {
  const ref = inquiry.referenceId || 'INQ';
  const html = renderSpecslookEmailLayout({
    preheader: `We received your inquiry (${ref}). Our concierge will reply shortly.`,
    badgeText: 'Support Ticket Received',
    badgeColor: 'green',
    heading: 'We Have Received Your Message',
    subheading: `Thank you for contacting Specslook, ${firstNameOf(inquiry.name)}. Our eyewear concierge team is reviewing your request.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Reference ID', value: ref, mono: true },
        { label: 'Topic', value: inquiry.topic },
        { label: 'Your Email', value: inquiry.email },
      ])}
      <div style="margin:14px 0;padding:14px;background-color:#FAFAFA;border-left:3px solid #0A0A0A;font-size:13px;color:#404040;white-space:pre-line;">
        ${escapeHtml(inquiry.message)}
      </div>
      <p style="font-size:13px;color:#525252;">
        For urgent order or prescription help, reach us on WhatsApp at <strong>${escapeHtml(BRAND_CONFIG.supportPhone)}</strong> (Mon–Sun, 9:00 AM – 9:00 PM IST).
      </p>
    `,
    ctaLabel: 'Chat on WhatsApp',
    ctaUrl: BRAND_CONFIG.supportWhatsAppUrl,
  });

  const text = [
    `SUPPORT REQUEST RECEIVED — ${ref}`,
    `Hi ${firstNameOf(inquiry.name)},`,
    '',
    `Topic: ${inquiry.topic}`,
    'Message:',
    inquiry.message,
    '',
    `Our concierge team will reply to ${inquiry.email} shortly.`,
    renderPlainTextFooter(),
  ].join('\n');

  return { subject: `We Received Your Inquiry (${ref}) | Specslook`, html, text };
}

export function buildOrderUpdateTemplate(order: EmailOrderSnapshot, updateTitle: string, updateMessage: string): EmailTemplateOutput {
  const ref = orderRef(order);
  const html = renderSpecslookEmailLayout({
    preheader: updateTitle || `Important update regarding order ${ref}.`,
    badgeText: 'Order Update',
    badgeColor: 'neutral',
    heading: updateTitle || `Update on Order ${ref}`,
    subheading: `There is an important update on your Specslook order ${ref}.`,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Order Number', value: ref, mono: true },
        { label: 'Current Status', value: order.orderStatus },
      ])}
      <p style="font-size:14px;color:#262626;white-space:pre-line;">${escapeHtml(updateMessage)}</p>
    `,
    ctaLabel: 'Track Your Order',
    ctaUrl: BRAND_CONFIG.trackingUrl,
  });

  const text = [
    `ORDER UPDATE — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    updateTitle,
    updateMessage,
    `Track your order: ${BRAND_CONFIG.trackingUrl}`,
    renderPlainTextFooter(),
  ].join('\n');

  return { subject: `${updateTitle || 'Order Update'} — ${ref} | Specslook`, html, text };
}

export function buildProductReviewRequestTemplate(order: EmailOrderSnapshot): EmailTemplateOutput {
  const ref = orderRef(order);
  const html = renderSpecslookEmailLayout({
    preheader: `How are you enjoying your Specslook eyewear from order ${ref}?`,
    badgeText: 'Share Your Feedback',
    badgeColor: 'neutral',
    heading: 'How Do Your New Frames Look?',
    subheading: `We hope you are enjoying your eyewear from order ${ref}. Your feedback helps fellow shoppers choose their perfect pair.`,
    bodyHtml: `
      ${renderOrderItemsTable(order)}
      <p style="font-size:13px;color:#525252;">
        If anything wasn't perfect, please reply to this email or WhatsApp us at <strong>${escapeHtml(BRAND_CONFIG.supportPhone)}</strong> before leaving a review so we can make it right immediately.
      </p>
    `,
    ctaLabel: 'Visit Specslook',
    ctaUrl: BRAND_CONFIG.websiteUrl,
  });

  const text = [
    `HOW DO YOU LIKE YOUR SPECSLOOK EYEWEAR? — ${ref}`,
    `Hi ${firstNameOf(order.customerName)},`,
    '',
    `We'd love to hear your thoughts on order ${ref}. Visit ${BRAND_CONFIG.websiteUrl} to leave a review.`,
    renderPlainTextFooter(),
  ].join('\n');

  return { subject: `How Are You Enjoying Your Specslook Frames? (${ref})`, html, text };
}

// =========================================================================
// ADMIN ALERT TEMPLATES
// =========================================================================

export function buildAdminOrderAlertTemplate(params: {
  badgeText: string;
  badgeColor: 'red' | 'green' | 'amber' | 'neutral';
  heading: string;
  summary: string;
  order: EmailOrderSnapshot;
  extraRows?: Array<{ label: string; value: string; mono?: boolean }>;
  subjectPrefix: string;
}): EmailTemplateOutput {
  const ref = orderRef(params.order);
  const metaRows: Array<{ label: string; value: string; mono?: boolean }> = [
    { label: 'Order ID / Number', value: ref, mono: true },
    { label: 'Customer Name', value: params.order.customerName },
    { label: 'Customer Email', value: params.order.customerEmail || 'Not provided' },
    { label: 'Customer Phone', value: params.order.customerPhone || 'Not provided' },
    { label: 'Total Order Value', value: formatINR(params.order.total) },
    { label: 'Payment Method', value: 'Online Prepaid (PayU)' },
    { label: 'Payment Status', value: params.order.paymentStatus },
    { label: 'Order Status', value: params.order.orderStatus },
    { label: 'Transaction ID', value: params.order.mihpayid || params.order.transactionId || 'N/A', mono: true },
    ...(params.extraRows || []),
  ];

  const html = renderSpecslookEmailLayout({
    preheader: `${params.subjectPrefix}: ${ref} — ${formatINR(params.order.total)}`,
    badgeText: params.badgeText,
    badgeColor: params.badgeColor,
    heading: params.heading,
    subheading: params.summary,
    isAdminEmail: true,
    bodyHtml: `
      ${renderOrderMetaGrid(metaRows)}
      ${renderOrderItemsTable(params.order)}
      ${renderShippingBlock(params.order)}
    `,
    ctaLabel: 'Open Admin Dashboard',
    ctaUrl: BRAND_CONFIG.adminDashboardUrl,
  });

  const text = [
    `[ADMIN] ${params.subjectPrefix} — ${ref}`,
    params.summary,
    '',
    ...metaRows.filter((r) => Boolean(r.value)).map((r) => `${r.label}: ${r.value}`),
    '',
    formatOrderSummaryText(params.order),
    '',
    `Admin Dashboard: ${BRAND_CONFIG.adminDashboardUrl}`,
    renderPlainTextFooter(),
  ].join('\n');

  return {
    subject: `[ADMIN] ${params.subjectPrefix}: ${ref} (${formatINR(params.order.total)})`,
    html,
    text,
  };
}

export function buildAdminSystemAlertTemplate(params: {
  badgeText: string;
  heading: string;
  summary: string;
  rows: Array<{ label: string; value: string; mono?: boolean }>;
  subject: string;
}): EmailTemplateOutput {
  const html = renderSpecslookEmailLayout({
    preheader: params.summary,
    badgeText: params.badgeText,
    badgeColor: 'red',
    heading: params.heading,
    subheading: params.summary,
    isAdminEmail: true,
    bodyHtml: renderOrderMetaGrid(params.rows),
    ctaLabel: 'Open Admin Dashboard',
    ctaUrl: BRAND_CONFIG.adminDashboardUrl,
  });

  const text = [
    `[ADMIN ALERT] ${params.heading}`,
    params.summary,
    '',
    ...params.rows.filter((r) => Boolean(r.value)).map((r) => `${r.label}: ${r.value}`),
    '',
    `Admin Dashboard: ${BRAND_CONFIG.adminDashboardUrl}`,
    renderPlainTextFooter(),
  ].join('\n');

  return { subject: `[ADMIN] ${params.subject}`, html, text };
}

export function buildAdminSupportInquiryTemplate(inquiry: SupportInquiryPayload): EmailTemplateOutput {
  const ref = inquiry.referenceId || 'INQ';
  const html = renderSpecslookEmailLayout({
    preheader: `New concierge inquiry (${ref}) from ${inquiry.name}`,
    badgeText: 'New Support Inquiry',
    badgeColor: 'amber',
    heading: `Customer Inquiry: ${inquiry.topic}`,
    subheading: `Submitted via specslook.com Contact page by ${inquiry.name}.`,
    isAdminEmail: true,
    bodyHtml: `
      ${renderOrderMetaGrid([
        { label: 'Reference ID', value: ref, mono: true },
        { label: 'Customer Name', value: inquiry.name },
        { label: 'Customer Email', value: inquiry.email },
        { label: 'Phone', value: inquiry.phone || 'Not provided' },
        { label: 'Topic', value: inquiry.topic },
      ])}
      <div style="margin:14px 0;padding:14px;background-color:#FAFAFA;border-left:3px solid #DC2626;font-size:13px;color:#171717;white-space:pre-line;">
        ${escapeHtml(inquiry.message)}
      </div>
    `,
    ctaLabel: 'Reply via Email',
    ctaUrl: undefined,
  });

  const text = [
    `[ADMIN] NEW SUPPORT INQUIRY — ${ref}`,
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    `Phone: ${inquiry.phone || 'Not provided'}`,
    `Topic: ${inquiry.topic}`,
    '',
    inquiry.message,
    renderPlainTextFooter(),
  ].join('\n');

  return { subject: `[ADMIN] Support Inquiry (${ref}): ${inquiry.topic}`, html, text };
}
