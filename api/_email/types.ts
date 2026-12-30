export type EmailEventKey =
  // Customer — Order & Payment
  | 'order_confirmation'
  | 'payment_success'
  | 'payment_failed'
  | 'payment_pending'
  | 'payment_retry_success'
  | 'order_confirmation_delayed'
  // Customer — Order Processing & Fulfillment
  | 'order_processing'
  | 'order_packed'
  | 'order_shipped'
  | 'out_for_delivery'
  | 'order_delivered'
  | 'order_delayed'
  | 'order_on_hold'
  // Customer — Cancellation & Refunds
  | 'cancellation_request_received'
  | 'order_cancelled'
  | 'refund_initiated'
  | 'refund_processed'
  | 'refund_failed'
  | 'partial_refund'
  | 'refund_delay'
  // Customer — Other
  | 'prive_welcome'
  | 'prebook_confirmation'
  | 'support_acknowledgement'
  | 'return_exchange_acknowledgement'
  | 'order_update'
  | 'product_review_request'
  // Admin Notifications
  | 'admin_new_paid_order'
  | 'admin_payment_success'
  | 'admin_payment_failed'
  | 'admin_payment_pending'
  | 'admin_payment_verification_issue'
  | 'admin_cancellation_request'
  | 'admin_order_cancelled'
  | 'admin_refund_request'
  | 'admin_refund_processed'
  | 'admin_refund_failed'
  | 'admin_partial_refund'
  | 'admin_order_shipped'
  | 'admin_email_failure'
  | 'admin_status_inconsistency'
  | 'admin_support_inquiry'
  | 'admin_return_exchange_request';

export type EmailRecipientRole = 'customer' | 'admin';

export interface EmailOrderItem {
  productId?: string;
  productName: string;
  sku?: string;
  variantName?: string;
  selectedLensType?: string;
  lensAddonName?: string;
  image?: string;
  price: number;
  quantity: number;
  total: number;
}

export interface EmailOrderSnapshot {
  id: string;
  orderNumber: string;
  createdAt?: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  items: EmailOrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingFee: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  transactionId?: string;
  mihpayid?: string;
  paymentMode?: string;
  orderStatus: string;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  estimatedDeliveryDate?: string;
  notes?: string;
}

export interface EmailTemplateOutput {
  subject: string;
  html: string;
  text: string;
}

export interface EmailLogEntry {
  idempotencyKey: string;
  event: EmailEventKey;
  role: EmailRecipientRole;
  orderId?: string;
  transactionId?: string;
  recipient: string;
  subject: string;
  status: 'sending' | 'sent' | 'failed' | 'skipped';
  attempts: number;
  resendMessageId?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmailSendResult {
  success: boolean;
  skipped?: boolean;
  duplicate?: boolean;
  event: EmailEventKey;
  recipient: string;
  idempotencyKey: string;
  resendMessageId?: string;
  attempts: number;
  error?: string;
}

export interface RefundDetails {
  refundAmount?: number;
  remainingAmount?: number;
  refundReference?: string;
  reason?: string;
  expectedTimeline?: string;
}

export interface SupportInquiryPayload {
  name: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
  referenceId?: string;
}
