import crypto from 'crypto';
import { Resend } from 'resend';
import {
  BRAND_CONFIG,
  formatINR,
  getEmailEnvConfig,
  isValidEmailAddress,
  resolveCourierTrackingUrl,
} from './config';
import {
  hasBeenSent,
  recordEmailAttemptStart,
  recordEmailResult,
} from './logger';
import {
  buildAdminOrderAlertTemplate,
  buildAdminSupportInquiryTemplate,
  buildAdminSystemAlertTemplate,
  buildCancellationRequestTemplate,
  buildDelayedOrderConfirmationTemplate,
  buildOrderCancelledTemplate,
  buildOrderConfirmationTemplate,
  buildOrderDelayedTemplate,
  buildOrderDeliveredTemplate,
  buildOrderOnHoldTemplate,
  buildOrderPackedTemplate,
  buildOrderProcessingTemplate,
  buildOrderShippedTemplate,
  buildOrderUpdateTemplate,
  buildOutForDeliveryTemplate,
  buildPartialRefundTemplate,
  buildPaymentFailedTemplate,
  buildPaymentPendingTemplate,
  buildPaymentRetrySuccessTemplate,
  buildPaymentSuccessTemplate,
  buildProductReviewRequestTemplate,
  buildRefundDelayTemplate,
  buildRefundFailedTemplate,
  buildRefundInitiatedTemplate,
  buildRefundProcessedTemplate,
  buildSupportAcknowledgementTemplate,
} from './templates';
import type {
  EmailEventKey,
  EmailOrderItem,
  EmailOrderSnapshot,
  EmailRecipientRole,
  EmailSendResult,
  EmailTemplateOutput,
  RefundDetails,
  SupportInquiryPayload,
} from './types';

export interface OutboundEmailMessage {
  from: string;
  to: string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  idempotencyKey?: string;
}

export type EmailTransportFn = (
  message: OutboundEmailMessage
) => Promise<{ id?: string; error?: { message: string; statusCode?: number; name?: string } | null }>;

let resendClient: Resend | null = null;
let cachedApiKey = '';
let customTransport: EmailTransportFn | null = null;
let retryBaseDelayMs = 250;

export function setEmailTransportForTest(
  transport: EmailTransportFn | null,
  options?: { retryBaseDelayMs?: number }
): void {
  customTransport = transport;
  if (typeof options?.retryBaseDelayMs === 'number') {
    retryBaseDelayMs = options.retryBaseDelayMs;
  } else if (!transport) {
    retryBaseDelayMs = 250;
  }
}

function getResendClient(apiKey: string): Resend {
  if (!resendClient || cachedApiKey !== apiKey) {
    resendClient = new Resend(apiKey);
    cachedApiKey = apiKey;
  }
  return resendClient;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sanitizeKeySegment(value?: string): string {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function buildIdempotencyKey(event: EmailEventKey, scope: string, recipient: string): string {
  const recipientHash = crypto.createHash('sha1').update(recipient.trim().toLowerCase()).digest('hex').slice(0, 10);
  const raw = `${event}:${sanitizeKeySegment(scope) || 'global'}:${recipientHash}`;
  return raw.slice(0, 120);
}

function isRetryableError(errMsg: string, statusCode?: number): boolean {
  if (statusCode === 429 || (typeof statusCode === 'number' && statusCode >= 500 && statusCode < 600)) {
    return true;
  }
  const lower = errMsg.toLowerCase();
  return (
    lower.includes('timeout') ||
    lower.includes('econnreset') ||
    lower.includes('etimedout') ||
    lower.includes('fetch failed') ||
    lower.includes('network') ||
    lower.includes('rate limit') ||
    lower.includes('429') ||
    lower.includes('502') ||
    lower.includes('503') ||
    lower.includes('504')
  );
}

async function defaultResendTransport(
  message: OutboundEmailMessage
): Promise<{ id?: string; error?: { message: string; statusCode?: number; name?: string } | null }> {
  const env = getEmailEnvConfig();
  if (!env.resendApiKey) {
    return { error: { message: 'RESEND_API_KEY is not configured', statusCode: 401 } };
  }
  const client = getResendClient(env.resendApiKey);
  const payload = {
    from: message.from,
    to: message.to,
    subject: message.subject,
    html: message.html,
    text: message.text,
    ...(message.replyTo ? { replyTo: message.replyTo } : {}),
  };
  const requestOptions = message.idempotencyKey ? { idempotencyKey: message.idempotencyKey } : undefined;
  let response = await client.emails.send(payload, requestOptions);
  if (response.error) {
    const statusCode = (response.error as any).statusCode;
    const msg = response.error.message || 'Resend API error';
    if (
      statusCode === 403 &&
      msg.toLowerCase().includes('not verified') &&
      !payload.from.includes('@send.specslook.com')
    ) {
      response = await client.emails.send(
        { ...payload, from: 'Specslook Orders <orders@send.specslook.com>' },
        requestOptions
      );
      if (!response.error) {
        return { id: response.data?.id };
      }
    }
    const finalStatus = (response.error as any)?.statusCode;
    return {
      error: {
        message: response.error?.message || msg,
        statusCode: typeof finalStatus === 'number' ? finalStatus : undefined,
        name: response.error?.name,
      },
    };
  }
  return { id: response.data?.id };
}

export async function sendEmailWithReliability(params: {
  event: EmailEventKey;
  role: EmailRecipientRole;
  recipient: string;
  template: EmailTemplateOutput;
  scope: string;
  orderId?: string;
  transactionId?: string;
  replyTo?: string;
  maxAttempts?: number;
  allowRetryAfterPreviousSuccess?: boolean;
  suppressFailureAlert?: boolean;
}): Promise<EmailSendResult> {
  const recipient = String(params.recipient || '').trim();
  const idempotencyKey = buildIdempotencyKey(params.event, params.scope, recipient || 'missing');

  // Guard 1: Invalid or missing recipient email
  if (!isValidEmailAddress(recipient)) {
    const reason = 'Recipient email address is missing or invalid';
    recordEmailAttemptStart({
      idempotencyKey,
      event: params.event,
      role: params.role,
      orderId: params.orderId,
      transactionId: params.transactionId,
      recipient: recipient || 'missing',
      subject: params.template.subject,
    });
    recordEmailResult(idempotencyKey, 'skipped', { error: reason, attempts: 0 });
    return {
      success: false,
      skipped: true,
      event: params.event,
      recipient,
      idempotencyKey,
      attempts: 0,
      error: reason,
    };
  }

  // Guard 2: Idempotency check (prevent duplicate sends)
  if (!params.allowRetryAfterPreviousSuccess && hasBeenSent(idempotencyKey)) {
    return {
      success: true,
      duplicate: true,
      skipped: true,
      event: params.event,
      recipient,
      idempotencyKey,
      attempts: 0,
    };
  }

  // Guard 3: Missing RESEND_API_KEY (when not using mock transport)
  const env = getEmailEnvConfig();
  if (!customTransport && !env.isConfigured) {
    const reason = 'RESEND_API_KEY is not configured in server environment';
    recordEmailAttemptStart({
      idempotencyKey,
      event: params.event,
      role: params.role,
      orderId: params.orderId,
      transactionId: params.transactionId,
      recipient,
      subject: params.template.subject,
    });
    recordEmailResult(idempotencyKey, 'skipped', { error: reason, attempts: 0 });
    return {
      success: false,
      skipped: true,
      event: params.event,
      recipient,
      idempotencyKey,
      attempts: 0,
      error: reason,
    };
  }

  const maxAttempts = Math.min(4, Math.max(1, params.maxAttempts ?? 3));
  const transport = customTransport || defaultResendTransport;
  let lastError = 'Unknown email delivery failure';
  let lastStatusCode: number | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    recordEmailAttemptStart({
      idempotencyKey,
      event: params.event,
      role: params.role,
      orderId: params.orderId,
      transactionId: params.transactionId,
      recipient,
      subject: params.template.subject,
    });

    try {
      const result = await transport({
        from: env.fromEmail,
        to: [recipient],
        subject: params.template.subject,
        html: params.template.html,
        text: params.template.text,
        replyTo: params.replyTo || env.replyToEmail,
        idempotencyKey,
      });

      if (!result.error) {
        recordEmailResult(idempotencyKey, 'sent', {
          resendMessageId: result.id,
          attempts: attempt,
        });
        return {
          success: true,
          event: params.event,
          recipient,
          idempotencyKey,
          resendMessageId: result.id,
          attempts: attempt,
        };
      }

      lastError = result.error.message || 'Resend rejected email';
      lastStatusCode = result.error.statusCode;

      if (attempt < maxAttempts && isRetryableError(lastError, lastStatusCode)) {
        const delay = retryBaseDelayMs * Math.pow(2, attempt - 1);
        await sleep(delay);
        continue;
      }
      break;
    } catch (err: any) {
      lastError = err?.message || String(err);
      lastStatusCode = typeof err?.statusCode === 'number' ? err.statusCode : undefined;
      if (attempt < maxAttempts && isRetryableError(lastError, lastStatusCode)) {
        const delay = retryBaseDelayMs * Math.pow(2, attempt - 1);
        await sleep(delay);
        continue;
      }
      break;
    }
  }

  recordEmailResult(idempotencyKey, 'failed', {
    error: lastError,
    attempts: maxAttempts,
  });
  console.error(`[email-service] Failed sending ${params.event} to ${recipient}: ${lastError}`);

  // Send admin alert for customer email failure (guarded strictly against recursion)
  if (
    params.role === 'customer' &&
    params.event !== 'admin_email_failure' &&
    !params.suppressFailureAlert
  ) {
    await notifyAdminEmailFailure({
      failedEvent: params.event,
      recipient,
      orderId: params.orderId,
      transactionId: params.transactionId,
      error: lastError,
    }).catch(() => {});
  }

  return {
    success: false,
    event: params.event,
    recipient,
    idempotencyKey,
    attempts: maxAttempts,
    error: lastError,
  };
}

async function sendToAdmins(params: {
  event: EmailEventKey;
  template: EmailTemplateOutput;
  scope: string;
  orderId?: string;
  transactionId?: string;
  replyTo?: string;
  suppressFailureAlert?: boolean;
}): Promise<EmailSendResult[]> {
  const env = getEmailEnvConfig();
  if (env.adminEmails.length === 0) {
    return [
      {
        success: false,
        skipped: true,
        event: params.event,
        recipient: 'admin_not_configured',
        idempotencyKey: buildIdempotencyKey(params.event, params.scope, 'admin_not_configured'),
        attempts: 0,
        error: 'ADMIN_NOTIFICATION_EMAIL is not configured or invalid',
      },
    ];
  }

  const results: EmailSendResult[] = [];
  for (const adminEmail of env.adminEmails) {
    const res = await sendEmailWithReliability({
      event: params.event,
      role: 'admin',
      recipient: adminEmail,
      template: params.template,
      scope: params.scope,
      orderId: params.orderId,
      transactionId: params.transactionId,
      replyTo: params.replyTo,
      suppressFailureAlert: params.suppressFailureAlert ?? params.event === 'admin_email_failure',
    });
    results.push(res);
  }
  return results;
}

async function notifyAdminEmailFailure(details: {
  failedEvent: EmailEventKey;
  recipient: string;
  orderId?: string;
  transactionId?: string;
  error: string;
}): Promise<EmailSendResult[]> {
  const scope = `${details.failedEvent}-${details.orderId || details.transactionId || 'global'}-${new Date().toISOString().slice(0, 13)}`;
  const template = buildAdminSystemAlertTemplate({
    badgeText: 'Email Delivery Failure',
    heading: 'Transactional Email Failed',
    summary: `Resend failed to deliver "${details.failedEvent}" to ${details.recipient} after retry attempts.`,
    subject: `Email Failure: ${details.failedEvent} (${details.orderId || details.transactionId || 'N/A'})`,
    rows: [
      { label: 'Event Key', value: details.failedEvent, mono: true },
      { label: 'Intended Recipient', value: details.recipient },
      ...(details.orderId ? [{ label: 'Order ID', value: details.orderId, mono: true }] : []),
      ...(details.transactionId ? [{ label: 'Transaction ID', value: details.transactionId, mono: true }] : []),
      { label: 'Error Message', value: details.error },
      { label: 'Timestamp', value: new Date().toISOString(), mono: true },
    ],
  });
  return sendToAdmins({
    event: 'admin_email_failure',
    template,
    scope,
    orderId: details.orderId,
    transactionId: details.transactionId,
    suppressFailureAlert: true,
  });
}

// =========================================================================
// FIRESTORE REST LOOKUP & SNAPSHOT CONVERTER
// =========================================================================

export function firestoreDocToEmailSnapshot(docId: string, fields: Record<string, any>): EmailOrderSnapshot {
  const getStr = (f: any): string => (typeof f?.stringValue === 'string' ? f.stringValue : '');
  const getNum = (f: any): number => Number(f?.integerValue ?? f?.doubleValue ?? 0) || 0;

  const txnid = getStr(fields.txnid) || docId;
  const rawPayStatus = getStr(fields.payStatus) || 'pending';
  const rawStatus = getStr(fields.status) || 'processing';
  const courier = getStr(fields.courier);
  const tracking = getStr(fields.tracking);
  const total = getNum(fields.total);

  const items: EmailOrderItem[] = [];
  if (Array.isArray(fields.items?.arrayValue?.values)) {
    for (const val of fields.items.arrayValue.values) {
      const m = val?.mapValue?.fields || {};
      const qty = Math.max(1, getNum(m.qty || m.quantity));
      const price = getNum(m.price);
      items.push({
        productId: getStr(m.id || m.productId) || undefined,
        productName: getStr(m.name || m.productName) || 'Specslook Eyewear',
        selectedLensType: getStr(m.lensType || m.selectedLensType) || undefined,
        image: getStr(m.image) || undefined,
        price,
        quantity: qty,
        total: price * qty,
      });
    }
  }

  if (items.length === 0) {
    items.push({
      productName: 'Specslook Luxury Eyewear',
      price: total,
      quantity: 1,
      total,
    });
  }

  const subtotal = items.reduce((sum, i) => sum + i.total, 0) || total;
  const discount = subtotal > total ? subtotal - total : 0;

  return {
    id: docId,
    orderNumber: txnid,
    createdAt: fields.createdAt?.timestampValue || new Date().toISOString(),
    customerName: getStr(fields.custName) || 'Valued Customer',
    customerEmail: getStr(fields.custEmail),
    customerPhone: getStr(fields.custPhone) || undefined,
    shippingAddress: getStr(fields.address) || undefined,
    city: getStr(fields.city) || undefined,
    items,
    subtotal,
    discount,
    shippingFee: 0,
    total,
    paymentMethod: 'payu',
    paymentStatus: rawPayStatus === 'paid' ? 'Paid' : rawPayStatus === 'failed' ? 'Failed' : 'Pending',
    transactionId: txnid,
    orderStatus: rawStatus,
    courierName: courier || undefined,
    trackingNumber: tracking || undefined,
    trackingUrl: resolveCourierTrackingUrl(courier, tracking),
  };
}

export async function fetchOrderFromFirestore(orderIdOrTxn: string): Promise<EmailOrderSnapshot | null> {
  const cleanId = String(orderIdOrTxn || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '');
  if (cleanId.length < 3) return null;
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${BRAND_CONFIG.firestoreProjectId}/databases/${BRAND_CONFIG.firestoreDatabaseId}/documents/orders/${encodeURIComponent(cleanId)}`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data = (await response.json()) as { fields?: Record<string, any> };
    if (!data?.fields) return null;
    return firestoreDocToEmailSnapshot(cleanId, data.fields);
  } catch {
    return null;
  }
}

export function orderToEmailSnapshot(raw: Record<string, any>): EmailOrderSnapshot {
  const customer = raw.customer && typeof raw.customer === 'object' ? raw.customer : {};
  const rawItems: any[] = Array.isArray(raw.items) ? raw.items : [];
  const items: EmailOrderItem[] = rawItems.map((it) => {
    const qty = Math.max(1, Number(it.quantity ?? it.qty ?? 1) || 1);
    const price = Number(it.price ?? 0) || 0;
    const lineTotal = Number(it.total ?? price * qty) || price * qty;
    return {
      productId: it.productId || it.id || undefined,
      productName: String(it.productName || it.name || 'Specslook Eyewear'),
      sku: it.sku ? String(it.sku) : undefined,
      variantName: it.variantName ? String(it.variantName) : undefined,
      selectedLensType: it.selectedLensType || it.lensType || undefined,
      lensAddonName: it.lensAddon?.name || it.lensAddonName || undefined,
      image: it.image ? String(it.image) : undefined,
      price,
      quantity: qty,
      total: lineTotal,
    };
  });

  const subtotal =
    Number(raw.subtotal) || items.reduce((sum, i) => sum + i.total, 0) || Number(raw.total) || 0;
  const total = Number(raw.total) || Math.max(0, subtotal - (Number(raw.discount) || 0) + (Number(raw.shippingFee) || 0));
  const discount = Number(raw.discount) || 0;
  const shippingFee = Number(raw.shippingFee) || 0;

  const courierName = raw.courierName || raw.courier || undefined;
  const trackingNumber = raw.trackingNumber || raw.tracking || undefined;

  return {
    id: String(raw.id || raw.docId || raw.orderNumber || raw.paymentTransactionId || ''),
    orderNumber: String(raw.orderNumber || raw.txnid || raw.id || ''),
    createdAt: raw.createdAt || new Date().toISOString(),
    customerName: String(customer.fullName || raw.customerName || raw.custName || 'Valued Customer'),
    customerEmail: String(customer.email || raw.customerEmail || raw.custEmail || '').trim(),
    customerPhone: customer.phone || raw.customerPhone || raw.custPhone || undefined,
    shippingAddress:
      [customer.addressLine1, customer.addressLine2].filter(Boolean).join(', ') ||
      raw.shippingAddress ||
      raw.address ||
      undefined,
    city: customer.city || raw.city || undefined,
    state: customer.state || raw.state || undefined,
    pinCode: customer.pinCode || raw.pinCode || undefined,
    items: items.length > 0 ? items : [{ productName: 'Specslook Luxury Eyewear', price: total, quantity: 1, total }],
    subtotal,
    discount,
    couponCode: raw.couponCode || undefined,
    shippingFee,
    total,
    paymentMethod: 'payu',
    paymentStatus: String(raw.paymentStatus || raw.payStatus || 'Pending'),
    transactionId: raw.paymentTransactionId || raw.transactionId || raw.txnid || undefined,
    mihpayid: raw.mihpayid || undefined,
    paymentMode: raw.paymentMode || undefined,
    orderStatus: String(raw.orderStatus || raw.status || 'Pending'),
    courierName,
    trackingNumber,
    trackingUrl: resolveCourierTrackingUrl(courierName, trackingNumber, raw.trackingUrl),
    estimatedDeliveryDate: raw.estimatedDeliveryDate || undefined,
    notes: raw.notes || undefined,
  };
}

// =========================================================================
// HIGH-LEVEL DOMAIN DISPATCHERS
// =========================================================================

export async function notifyPaymentSuccess(
  order: EmailOrderSnapshot,
  options?: { isRetry?: boolean; isDelayed?: boolean }
): Promise<{ customer: EmailSendResult[]; admin: EmailSendResult[] }> {
  const paidOrder: EmailOrderSnapshot = { ...order, paymentStatus: 'Paid', orderStatus: 'Confirmed' };
  const scopeBase = paidOrder.mihpayid || paidOrder.transactionId || paidOrder.id || paidOrder.orderNumber;
  const customerResults: EmailSendResult[] = [];
  const adminResults: EmailSendResult[] = [];

  if (options?.isRetry) {
    customerResults.push(
      await sendEmailWithReliability({
        event: 'payment_retry_success',
        role: 'customer',
        recipient: paidOrder.customerEmail,
        template: buildPaymentRetrySuccessTemplate(paidOrder),
        scope: scopeBase,
        orderId: paidOrder.id,
        transactionId: paidOrder.transactionId,
      })
    );
  } else if (options?.isDelayed) {
    customerResults.push(
      await sendEmailWithReliability({
        event: 'order_confirmation_delayed',
        role: 'customer',
        recipient: paidOrder.customerEmail,
        template: buildDelayedOrderConfirmationTemplate(paidOrder),
        scope: scopeBase,
        orderId: paidOrder.id,
        transactionId: paidOrder.transactionId,
      })
    );
  } else {
    customerResults.push(
      await sendEmailWithReliability({
        event: 'order_confirmation',
        role: 'customer',
        recipient: paidOrder.customerEmail,
        template: buildOrderConfirmationTemplate(paidOrder),
        scope: paidOrder.id || scopeBase,
        orderId: paidOrder.id,
        transactionId: paidOrder.transactionId,
      })
    );
  }

  // Always send separate verified payment receipt email (idempotent per txn)
  customerResults.push(
    await sendEmailWithReliability({
      event: 'payment_success',
      role: 'customer',
      recipient: paidOrder.customerEmail,
      template: buildPaymentSuccessTemplate(paidOrder),
      scope: scopeBase,
      orderId: paidOrder.id,
      transactionId: paidOrder.transactionId,
    })
  );

  adminResults.push(
    ...(await sendToAdmins({
      event: 'admin_new_paid_order',
      template: buildAdminOrderAlertTemplate({
        badgeText: 'New Paid Order',
        badgeColor: 'green',
        heading: options?.isRetry
          ? 'Paid Order Received (After Retry)'
          : options?.isDelayed
            ? 'Paid Order Confirmed (Delayed Verification)'
            : 'New Online Prepaid Order',
        summary: `Verified PayU payment of ${formatINR(paidOrder.total)} received from ${paidOrder.customerName}.`,
        order: paidOrder,
        subjectPrefix: 'New Paid Order',
      }),
      scope: paidOrder.id || scopeBase,
      orderId: paidOrder.id,
      transactionId: paidOrder.transactionId,
    }))
  );

  adminResults.push(
    ...(await sendToAdmins({
      event: 'admin_payment_success',
      template: buildAdminOrderAlertTemplate({
        badgeText: 'Payment Verified',
        badgeColor: 'green',
        heading: 'PayU Payment Success Confirmed',
        summary: `Transaction ${paidOrder.mihpayid || paidOrder.transactionId || paidOrder.orderNumber} verified server-side.`,
        order: paidOrder,
        subjectPrefix: 'Payment Success',
      }),
      scope: scopeBase,
      orderId: paidOrder.id,
      transactionId: paidOrder.transactionId,
    }))
  );

  return { customer: customerResults, admin: adminResults };
}

export async function notifyPaymentFailed(
  order: EmailOrderSnapshot,
  reason?: string
): Promise<{ customer: EmailSendResult; admin: EmailSendResult[] }> {
  const failedOrder: EmailOrderSnapshot = { ...order, paymentStatus: 'Failed' };
  const scope = failedOrder.mihpayid || failedOrder.transactionId || failedOrder.id || failedOrder.orderNumber;

  const customer = await sendEmailWithReliability({
    event: 'payment_failed',
    role: 'customer',
    recipient: failedOrder.customerEmail,
    template: buildPaymentFailedTemplate(failedOrder, reason),
    scope,
    orderId: failedOrder.id,
    transactionId: failedOrder.transactionId,
  });

  const admin = await sendToAdmins({
    event: 'admin_payment_failed',
    template: buildAdminOrderAlertTemplate({
      badgeText: 'Payment Failed',
      badgeColor: 'red',
      heading: 'PayU Payment Failed',
      summary: reason || 'PayU confirmed a failed or cancelled transaction.',
      order: failedOrder,
      subjectPrefix: 'Payment Failed',
      extraRows: reason ? [{ label: 'Failure Reason', value: reason }] : undefined,
    }),
    scope,
    orderId: failedOrder.id,
    transactionId: failedOrder.transactionId,
  });

  return { customer, admin };
}

export async function notifyPaymentPending(
  order: EmailOrderSnapshot,
  note?: string
): Promise<{ customer: EmailSendResult; admin: EmailSendResult[] }> {
  const pendingOrder: EmailOrderSnapshot = { ...order, paymentStatus: 'Pending' };
  const scope = pendingOrder.mihpayid || pendingOrder.transactionId || pendingOrder.id || pendingOrder.orderNumber;

  const customer = await sendEmailWithReliability({
    event: 'payment_pending',
    role: 'customer',
    recipient: pendingOrder.customerEmail,
    template: buildPaymentPendingTemplate(pendingOrder),
    scope,
    orderId: pendingOrder.id,
    transactionId: pendingOrder.transactionId,
  });

  const admin = await sendToAdmins({
    event: 'admin_payment_pending',
    template: buildAdminOrderAlertTemplate({
      badgeText: 'Payment Pending',
      badgeColor: 'amber',
      heading: 'PayU Payment Awaiting Verification',
      summary: note || 'Transaction returned pending status. Do not fulfill until verified.',
      order: pendingOrder,
      subjectPrefix: 'Payment Pending',
    }),
    scope,
    orderId: pendingOrder.id,
    transactionId: pendingOrder.transactionId,
  });

  return { customer, admin };
}

export async function notifyPaymentVerificationIssue(params: {
  order?: EmailOrderSnapshot | null;
  transactionId?: string;
  orderId?: string;
  reason: string;
  receivedAmount?: string;
  payuStatus?: string;
}): Promise<EmailSendResult[]> {
  const scope = `${params.transactionId || params.orderId || 'unknown'}-${sanitizeKeySegment(params.reason).slice(0, 24)}`;
  const template = buildAdminSystemAlertTemplate({
    badgeText: 'Verification Alert',
    heading: 'Payment Verification Issue Detected',
    summary: params.reason,
    subject: `Payment Verification Issue: ${params.orderId || params.transactionId || 'Unknown'}`,
    rows: [
      ...(params.orderId ? [{ label: 'Order ID', value: params.orderId, mono: true }] : []),
      ...(params.transactionId ? [{ label: 'Transaction ID', value: params.transactionId, mono: true }] : []),
      ...(params.payuStatus ? [{ label: 'Reported PayU Status', value: params.payuStatus }] : []),
      ...(params.receivedAmount ? [{ label: 'Reported Amount', value: `₹${params.receivedAmount}` }] : []),
      ...(params.order ? [{ label: 'Expected Order Total', value: formatINR(params.order.total) }] : []),
      { label: 'Action Required', value: 'Manually verify in PayU Merchant Dashboard before marking paid or failed.' },
    ],
  });

  return sendToAdmins({
    event: 'admin_payment_verification_issue',
    template,
    scope,
    orderId: params.orderId || params.order?.id,
    transactionId: params.transactionId || params.order?.transactionId,
  });
}

export function normalizeOrderLifecycleEvent(rawStatus: string): EmailEventKey | null {
  const s = String(rawStatus || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  switch (s) {
    case 'processing':
    case 'lens_fitting':
    case 'in_processing':
    case 'crafting':
      return 'order_processing';
    case 'packed':
    case 'ready_to_ship':
    case 'ready_for_dispatch':
      return 'order_packed';
    case 'shipped':
    case 'dispatched':
      return 'order_shipped';
    case 'out_for_delivery':
      return 'out_for_delivery';
    case 'delivered':
      return 'order_delivered';
    case 'delayed':
    case 'order_delayed':
    case 'delivery_delay':
      return 'order_delayed';
    case 'on_hold':
    case 'hold':
    case 'order_on_hold':
      return 'order_on_hold';
    case 'cancelled':
    case 'canceled':
      return 'order_cancelled';
    default:
      return null;
  }
}

export async function notifyOrderStatusChange(params: {
  order: EmailOrderSnapshot;
  newStatus: string;
  previousStatus?: string;
  note?: string;
  reason?: string;
}): Promise<{ customer?: EmailSendResult; admin: EmailSendResult[]; skippedReason?: string }> {
  const event = normalizeOrderLifecycleEvent(params.newStatus);
  const prevNorm = String(params.previousStatus || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  const nextNorm = String(params.newStatus || '').trim().toLowerCase().replace(/[\s-]+/g, '_');

  if (!event) {
    return { admin: [], skippedReason: `Status "${params.newStatus}" does not map to a customer notification event` };
  }

  // Prevent repeated updates to the exact same status from spamming customers
  if (prevNorm && prevNorm === nextNorm && event !== 'order_shipped') {
    return { admin: [], skippedReason: 'Order status unchanged' };
  }

  // Contradictory state check: shipping or delivering an unpaid/failed order
  const payLower = params.order.paymentStatus.toLowerCase();
  if (
    (event === 'order_shipped' || event === 'out_for_delivery' || event === 'order_delivered') &&
    payLower === 'failed'
  ) {
    const adminInconsistency = await notifyStatusInconsistency({
      order: params.order,
      issue: `Order transitioned to "${params.newStatus}" while payment status is "${params.order.paymentStatus}".`,
    });
    return { admin: adminInconsistency, skippedReason: 'Blocked contradictory fulfillment email for failed payment' };
  }

  const orderIdScope = params.order.id || params.order.orderNumber;
  const scope =
    event === 'order_shipped' && params.order.trackingNumber
      ? `${orderIdScope}-${params.order.trackingNumber}`
      : orderIdScope;

  let template: EmailTemplateOutput;
  switch (event) {
    case 'order_processing':
      template = buildOrderProcessingTemplate(params.order, params.note || params.reason);
      break;
    case 'order_packed':
      template = buildOrderPackedTemplate(params.order, params.note || params.reason);
      break;
    case 'order_shipped':
      template = buildOrderShippedTemplate(params.order, params.note || params.reason);
      break;
    case 'out_for_delivery':
      template = buildOutForDeliveryTemplate(params.order, params.note || params.reason);
      break;
    case 'order_delivered':
      template = buildOrderDeliveredTemplate(params.order);
      break;
    case 'order_delayed':
      template = buildOrderDelayedTemplate(params.order, params.reason || params.note);
      break;
    case 'order_on_hold':
      template = buildOrderOnHoldTemplate(params.order, params.reason || params.note);
      break;
    case 'order_cancelled':
      template = buildOrderCancelledTemplate(params.order, params.reason || params.note);
      break;
    default:
      return { admin: [], skippedReason: 'Unhandled lifecycle event' };
  }

  const customer = await sendEmailWithReliability({
    event,
    role: 'customer',
    recipient: params.order.customerEmail,
    template,
    scope,
    orderId: params.order.id,
    transactionId: params.order.transactionId,
  });

  const admin: EmailSendResult[] = [];
  if (event === 'order_shipped') {
    admin.push(
      ...(await sendToAdmins({
        event: 'admin_order_shipped',
        template: buildAdminOrderAlertTemplate({
          badgeText: 'Order Shipped',
          badgeColor: 'green',
          heading: 'Shipment Dispatched',
          summary: `Dispatched via ${params.order.courierName || 'Courier'} (AWB: ${params.order.trackingNumber || 'N/A'}).`,
          order: params.order,
          subjectPrefix: 'Order Shipped',
        }),
        scope,
        orderId: params.order.id,
        transactionId: params.order.transactionId,
      }))
    );
  } else if (event === 'order_cancelled') {
    admin.push(
      ...(await sendToAdmins({
        event: 'admin_order_cancelled',
        template: buildAdminOrderAlertTemplate({
          badgeText: 'Order Cancelled',
          badgeColor: 'red',
          heading: 'Order Cancelled',
          summary: params.reason || params.note || 'Order marked as cancelled.',
          order: params.order,
          subjectPrefix: 'Order Cancelled',
        }),
        scope,
        orderId: params.order.id,
        transactionId: params.order.transactionId,
      }))
    );
  }

  return { customer, admin };
}

export async function notifyCancellationRequest(
  order: EmailOrderSnapshot,
  reason?: string
): Promise<{ customer: EmailSendResult; admin: EmailSendResult[] }> {
  const scope = order.id || order.orderNumber;
  const customer = await sendEmailWithReliability({
    event: 'cancellation_request_received',
    role: 'customer',
    recipient: order.customerEmail,
    template: buildCancellationRequestTemplate(order, reason),
    scope,
    orderId: order.id,
    transactionId: order.transactionId,
  });
  const admin = await sendToAdmins({
    event: 'admin_cancellation_request',
    template: buildAdminOrderAlertTemplate({
      badgeText: 'Cancellation Request',
      badgeColor: 'amber',
      heading: 'Customer Requested Cancellation',
      summary: reason || 'Customer submitted a cancellation request requiring review.',
      order,
      subjectPrefix: 'Cancellation Request',
    }),
    scope,
    orderId: order.id,
    transactionId: order.transactionId,
  });
  return { customer, admin };
}

export async function notifyRefundEvent(params: {
  order: EmailOrderSnapshot;
  type: 'initiated' | 'processed' | 'failed' | 'partial' | 'delay';
  refund: RefundDetails;
}): Promise<{ customer: EmailSendResult; admin: EmailSendResult[] }> {
  const refScope = `${params.order.id || params.order.orderNumber}-${params.refund.refundReference || params.refund.refundAmount || 'std'}`;

  let event: EmailEventKey;
  let template: EmailTemplateOutput;
  let adminEvent: EmailEventKey | null = null;
  let adminHeading = '';
  let adminBadge = '';
  let adminColor: 'red' | 'green' | 'amber' | 'neutral' = 'amber';

  switch (params.type) {
    case 'initiated':
      event = 'refund_initiated';
      template = buildRefundInitiatedTemplate(params.order, params.refund);
      adminEvent = 'admin_refund_request';
      adminHeading = 'Refund Initiated / Requested';
      adminBadge = 'Refund Initiated';
      adminColor = 'amber';
      break;
    case 'processed':
      event = 'refund_processed';
      template = buildRefundProcessedTemplate(params.order, params.refund);
      adminEvent = 'admin_refund_processed';
      adminHeading = 'Refund Processed & Confirmed';
      adminBadge = 'Refund Processed';
      adminColor = 'green';
      break;
    case 'failed':
      event = 'refund_failed';
      template = buildRefundFailedTemplate(params.order, params.refund);
      adminEvent = 'admin_refund_failed';
      adminHeading = 'URGENT: Refund Failed';
      adminBadge = 'Refund Failed';
      adminColor = 'red';
      break;
    case 'partial':
      event = 'partial_refund';
      template = buildPartialRefundTemplate(params.order, params.refund);
      adminEvent = 'admin_partial_refund';
      adminHeading = 'Partial Refund Issued';
      adminBadge = 'Partial Refund';
      adminColor = 'amber';
      break;
    case 'delay':
      event = 'refund_delay';
      template = buildRefundDelayTemplate(params.order, params.refund);
      break;
  }

  const customer = await sendEmailWithReliability({
    event,
    role: 'customer',
    recipient: params.order.customerEmail,
    template,
    scope: refScope,
    orderId: params.order.id,
    transactionId: params.order.transactionId,
  });

  const admin: EmailSendResult[] = [];
  if (adminEvent) {
    admin.push(
      ...(await sendToAdmins({
        event: adminEvent,
        template: buildAdminOrderAlertTemplate({
          badgeText: adminBadge,
          badgeColor: adminColor,
          heading: adminHeading,
          summary: params.refund.reason || `Refund amount: ${formatINR(params.refund.refundAmount ?? params.order.total)}.`,
          order: params.order,
          subjectPrefix: adminBadge,
          extraRows: [
            { label: 'Refund Amount', value: formatINR(params.refund.refundAmount ?? params.order.total) },
            ...(params.refund.remainingAmount !== undefined
              ? [{ label: 'Remaining Balance', value: formatINR(params.refund.remainingAmount) }]
              : []),
            ...(params.refund.refundReference
              ? [{ label: 'Refund Reference', value: params.refund.refundReference, mono: true }]
              : []),
          ],
        }),
        scope: refScope,
        orderId: params.order.id,
        transactionId: params.order.transactionId,
      }))
    );
  }

  return { customer, admin };
}

export async function notifyOrderUpdate(
  order: EmailOrderSnapshot,
  title: string,
  message: string
): Promise<EmailSendResult> {
  const digest = crypto.createHash('sha1').update(`${title}|${message}`).digest('hex').slice(0, 8);
  return sendEmailWithReliability({
    event: 'order_update',
    role: 'customer',
    recipient: order.customerEmail,
    template: buildOrderUpdateTemplate(order, title, message),
    scope: `${order.id || order.orderNumber}-${digest}`,
    orderId: order.id,
    transactionId: order.transactionId,
  });
}

export async function notifyProductReviewRequest(order: EmailOrderSnapshot): Promise<EmailSendResult> {
  return sendEmailWithReliability({
    event: 'product_review_request',
    role: 'customer',
    recipient: order.customerEmail,
    template: buildProductReviewRequestTemplate(order),
    scope: order.id || order.orderNumber,
    orderId: order.id,
    transactionId: order.transactionId,
  });
}

export async function notifySupportInquiry(
  inquiry: SupportInquiryPayload
): Promise<{ referenceId: string; customer: EmailSendResult; admin: EmailSendResult[] }> {
  const referenceId =
    inquiry.referenceId ||
    `SLQ-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
  const payload: SupportInquiryPayload = { ...inquiry, referenceId };

  const customer = await sendEmailWithReliability({
    event: 'support_acknowledgement',
    role: 'customer',
    recipient: payload.email,
    template: buildSupportAcknowledgementTemplate(payload),
    scope: referenceId,
  });

  const admin = await sendToAdmins({
    event: 'admin_support_inquiry',
    template: buildAdminSupportInquiryTemplate(payload),
    scope: referenceId,
    replyTo: payload.email,
  });

  return { referenceId, customer, admin };
}

export async function notifyStatusInconsistency(params: {
  order: EmailOrderSnapshot;
  issue: string;
}): Promise<EmailSendResult[]> {
  const digest = crypto.createHash('sha1').update(params.issue).digest('hex').slice(0, 8);
  const template = buildAdminSystemAlertTemplate({
    badgeText: 'Status Inconsistency',
    heading: 'Order / Payment Status Mismatch',
    summary: params.issue,
    subject: `Status Inconsistency: ${params.order.orderNumber || params.order.id}`,
    rows: [
      { label: 'Order ID', value: params.order.id || params.order.orderNumber, mono: true },
      { label: 'Payment Status', value: params.order.paymentStatus },
      { label: 'Order Status', value: params.order.orderStatus },
      { label: 'Issue', value: params.issue },
    ],
  });
  return sendToAdmins({
    event: 'admin_status_inconsistency',
    template,
    scope: `${params.order.id || params.order.orderNumber}-${digest}`,
    orderId: params.order.id,
    transactionId: params.order.transactionId,
  });
}
