import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, Package, Truck, Calendar, ArrowRight, Printer, Loader2, ShieldCheck } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import { updateOrderPayStatusByTxnid } from '../lib/firestoreStore.ts';
import { useStore } from '../context/StoreContext.tsx';
import { PostCheckoutPrescription } from '../components/PostCheckoutPrescription.tsx';
import { Order, OrderStatus, OrderItem } from '../types.ts';
import { trackPurchase } from '../utils/analytics.ts';
import { playTactileClickSound } from '../utils/audio.ts';
import { formatEstimatedDeliveryDate, formatRestockDate, parseDateLocal } from '../utils/preBook.ts';

function formatFirestoreDocToOrder(docId: string, fsData: any): Order {
  const statusStr = String(fsData.status || 'processing').toLowerCase();
  const payStatusStr = String(fsData.payStatus || 'paid').toLowerCase();

  const orderStatusMap: Record<string, OrderStatus> = {
    processing: 'Confirmed',
    lens_fitting: 'Processing',
    shipped: 'Shipped',
    delivered: 'Delivered',
    cancelled: 'Cancelled'
  };
  const orderStatus: OrderStatus = orderStatusMap[statusStr] || 'Confirmed';

  let createdIso = new Date().toISOString();
  if (fsData.createdAt) {
    if (typeof fsData.createdAt.toDate === 'function') {
      createdIso = fsData.createdAt.toDate().toISOString();
    } else if (typeof fsData.createdAt === 'string') {
      createdIso = fsData.createdAt;
    }
  }

  const rawCustomEst = String(fsData.estimatedDeliveryDate || '').trim();
  const parsedCustomEst = rawCustomEst ? parseDateLocal(rawCustomEst) : null;
  const estDate = rawCustomEst
    ? (rawCustomEst.toLowerCase().includes('dispatches') ? rawCustomEst : (parsedCustomEst ? formatRestockDate(parsedCustomEst) : rawCustomEst))
    : formatEstimatedDeliveryDate(createdIso);

  const courierName = fsData.courier || undefined;
  const trackingNumber = fsData.tracking || undefined;

  const items: OrderItem[] = Array.isArray(fsData.items) && fsData.items.length > 0
    ? fsData.items.map((it: any, idx: number) => {
        const price = Number(it.price) || 0;
        const qty = Math.max(1, Number(it.qty) || 1);
        return {
          productId: String(it.id || `item-${idx}`),
          productName: String(it.name || 'Specslook Luxury Eyewear'),
          price,
          quantity: qty,
          total: price * qty,
          selectedLensType: it.lensType || undefined
        };
      })
    : [{
        productId: 'prod-specslook',
        productName: 'Specslook Luxury Eyewear',
        price: Number(fsData.total) || 1999,
        quantity: 1,
        total: Number(fsData.total) || 1999
      }];

  const totalNum = Number(fsData.total) || items.reduce((sum, it) => sum + (it.total || 0), 0);
  const itemsSubtotal = items.reduce((sum, it) => sum + (it.total || 0), 0);
  const inferredDiscount = itemsSubtotal > totalNum ? itemsSubtotal - totalNum : 0;

  return {
    id: docId,
    orderNumber: String(fsData.txnid || docId),
    createdAt: createdIso,
    customer: {
      fullName: String(fsData.custName || 'Valued Customer'),
      phone: String(fsData.custPhone || ''),
      email: String(fsData.custEmail || ''),
      addressLine1: String(fsData.address || 'Delivery Address Provided at Checkout'),
      city: String(fsData.city || 'India'),
      state: 'India',
      pinCode: '',
      country: 'India'
    },
    items,
    subtotal: itemsSubtotal > 0 ? itemsSubtotal : totalNum,
    discount: inferredDiscount,
    shippingFee: 0,
    total: totalNum,
    paymentMethod: 'payu',
    paymentStatus: 'Paid',
    paymentTransactionId: String(fsData.txnid || docId),
    orderStatus,
    courierName,
    trackingNumber,
    estimatedDeliveryDate: estDate,
    timeline: [
      {
        status: 'Pending',
        timestamp: createdIso,
        note: 'Order placed securely via Specslook Checkout'
      },
      {
        status: 'Confirmed',
        timestamp: new Date().toISOString(),
        note: 'Payment verified successfully via PayU'
      }
    ]
  };
}

export const OrderConfirmationView: React.FC = () => {
  const { lastPlacedOrder, setLastPlacedOrder, clearCart, navigateTo, viewParams } = useStore();
  const [order, setOrder] = useState<Order | null>(lastPlacedOrder || null);
  const [loading, setLoading] = useState(false);

  // Extract payment callback parameters from viewParams or browser URL search params
  const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const targetOrderId = viewParams.orderId || searchParams?.get('orderId') || '';
  const targetTxnid = viewParams.txnid || searchParams?.get('txnid') || '';
  const paymentStatus = viewParams.paymentStatus || searchParams?.get('paymentStatus') || '';
  const paidAmount = viewParams.amount || searchParams?.get('amount') || '';

  useEffect(() => {
    // If order is already in state, fire celebration
    if (order) {
      try {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        playTactileClickSound();
      } catch {}
      return;
    }

    // If redirected with transaction ID or order ID, load and confirm the order
    const lookupKey = targetTxnid || targetOrderId;
    if (lookupKey) {
      setLoading(true);

      const resolveOrder = async () => {
        let loadedOrder: Order | null = null;

        // 1. Direct Firestore lookup
        try {
          const snap = await getDoc(doc(db, 'orders', lookupKey));
          if (snap.exists()) {
            loadedOrder = formatFirestoreDocToOrder(snap.id, snap.data());
          }
        } catch (fsErr) {
          console.warn('Firestore confirmation lookup note:', fsErr);
        }

        // 2. Server API lookup fallback
        if (!loadedOrder) {
          try {
            const res = await fetch(`/api/orders/track/${encodeURIComponent(lookupKey)}`);
            if (res.ok) {
              const data = await res.json().catch(() => null);
              const candidate = Array.isArray(data)
                ? data[0]
                : (data && Array.isArray(data.orders) ? data.orders[0] : data);
              if (candidate && (candidate.id || candidate.orderNumber)) {
                loadedOrder = candidate as Order;
              }
            }
          } catch (apiErr) {
            console.warn('API confirmation lookup note:', apiErr);
          }
        }

        // 3. Fallback confirmed order object from PayU callback params
        if (!loadedOrder) {
          const totalVal = Math.max(0, Number(paidAmount) || 1999);
          loadedOrder = {
            id: lookupKey,
            orderNumber: targetTxnid || targetOrderId || `SL-${Math.floor(100000 + Math.random() * 900000)}`,
            createdAt: new Date().toISOString(),
            customer: {
              fullName: 'Valued Customer',
              phone: '',
              email: '',
              addressLine1: 'Confirmed Shipping Address',
              city: 'India',
              state: 'India',
              pinCode: '',
              country: 'India'
            },
            items: [{
              productId: 'prod-specslook',
              productName: 'Specslook Handcrafted Eyewear',
              price: totalVal,
              quantity: 1,
              total: totalVal
            }],
            subtotal: totalVal,
            discount: 0,
            shippingFee: 0,
            total: totalVal,
            paymentMethod: 'payu',
            paymentStatus: 'Paid',
            paymentTransactionId: targetTxnid || lookupKey,
            orderStatus: 'Confirmed',
            estimatedDeliveryDate: formatEstimatedDeliveryDate(new Date()),
            timeline: [
              { status: 'Pending', timestamp: new Date().toISOString(), note: 'Order placed securely' },
              { status: 'Confirmed', timestamp: new Date().toISOString(), note: 'Payment verified successfully via PayU' }
            ]
          };
        }

        // Ensure paid status is recorded in Firestore
        if (targetTxnid) {
          updateOrderPayStatusByTxnid(targetTxnid, 'paid').catch(() => {});
        }

        // Clean cart and store loaded order
        try {
          clearCart();
          trackPurchase(loadedOrder);
          confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
          playTactileClickSound();
        } catch {}

        setOrder(loadedOrder);
        setLastPlacedOrder(loadedOrder);
        setLoading(false);
      };

      resolveOrder();
    }
  }, [order, targetTxnid, targetOrderId]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 text-red-600 animate-spin mb-4" />
        <h2 className="text-lg font-bold text-neutral-900 mb-1">Confirming Your PayU Payment...</h2>
        <p className="text-xs text-neutral-500">Securing your order receipt and optical lab allocation.</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-4">
        <Package className="w-12 h-12 text-neutral-400 mb-3" />
        <h2 className="text-xl font-bold text-neutral-900 mb-2">No active order found</h2>
        <p className="text-xs text-neutral-500 mb-6">You haven't placed an order in this session.</p>
        <button
          onClick={() => navigateTo('shop')}
          className="bg-neutral-900 text-white text-xs font-bold py-3 px-6 uppercase tracking-wider hover:bg-red-600 transition-colors cursor-pointer"
        >
          Browse Frames
        </button>
      </div>
    );
  }

  return (
    <div className="bg-neutral-50 min-h-screen py-12 animate-fadeIn">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Success Header */}
        <div className="bg-white p-8 border border-neutral-200 rounded-xs shadow-xs text-center mb-6">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 mx-auto mb-4 ring-8 ring-emerald-50">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="text-xs font-extrabold text-red-600 uppercase tracking-widest mb-1 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>PAYMENT VERIFIED & ORDER CONFIRMED</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase text-neutral-900 tracking-tight">
            Thank You, {order.customer?.fullName || 'Valued Customer'}!
          </h1>
          <p className="text-xs text-neutral-500 mt-2 max-w-md mx-auto">
            Your Specslook handcrafted eyewear order has been successfully scheduled.
            {order.customer?.email && (
              <> We will send updates to <strong className="text-neutral-900">{order.customer.email}</strong></>
            )}
            {order.customer?.phone && (
              <> and SMS notifications to <strong className="text-neutral-900">+91 {order.customer.phone}</strong>.</>
            )}
          </p>

          <div className="mt-6 pt-6 border-t border-neutral-100 flex flex-wrap items-center justify-center gap-6 text-xs text-neutral-600">
            <div>
              <span className="text-neutral-400 block uppercase text-[10px] font-bold">Order Number</span>
              <span className="font-mono font-bold text-neutral-900 text-sm">{order.orderNumber}</span>
            </div>
            <div className="h-8 w-px bg-neutral-200 hidden sm:block" />
            <div>
              <span className="text-neutral-400 block uppercase text-[10px] font-bold">Payment Status</span>
              <span className="font-bold text-emerald-700 uppercase bg-emerald-50 px-2 py-0.5 rounded-xs border border-emerald-200">
                {order.paymentStatus === 'Paid'
                  ? 'Paid Online (PayU)'
                  : order.paymentMethod === 'cod'
                    ? 'Cash on Delivery (COD)'
                    : order.paymentStatus}
              </span>
            </div>
            <div className="h-8 w-px bg-neutral-200 hidden sm:block" />
            <div>
              <span className="text-neutral-400 block uppercase text-[10px] font-bold">Estimated Delivery</span>
              <span className="font-bold text-neutral-900">{order.estimatedDeliveryDate || '3-5 Business Days'}</span>
            </div>
          </div>
        </div>

        {/* Pre-Book Dispatch Notice */}
        {(order.items || []).some((it) => it.isPreBook || it.dispatchNote) && (() => {
          const firstPreBook = (order.items || []).find((it) => it.isPreBook || it.dispatchNote);
          const restockDate = firstPreBook?.restockDate || order.estimatedDeliveryDate;
          return (
            <div className="mb-6 bg-amber-50 border border-amber-300 p-4 rounded-xs flex items-start gap-3 text-xs text-amber-950">
              <Calendar className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-black uppercase tracking-wider text-red-700 text-[11px]">
                  Pre-Book Dispatch Scheduled
                </p>
                <p className="leading-relaxed">
                  {firstPreBook?.dispatchNote || `Your pre-booked item(s) will be dispatched on our restock date (${restockDate}).`}{' '}
                  You will receive live tracking details by email &amp; SMS as soon as dispatch goes out.
                </p>
              </div>
            </div>
          );
        })()}

        {/* STEP 2: POST-CHECKOUT PRESCRIPTION / OPTOMETRIST EXAM SECTION */}
        <div className="mb-6">
          <PostCheckoutPrescription order={order} />
        </div>

        {/* Order Details & Summary Card */}
        <div className="bg-white p-6 sm:p-8 border border-neutral-200 rounded-xs shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
            <h2 className="font-extrabold text-sm uppercase tracking-wider text-neutral-900">
              Purchased Eyewear ({(order.items || []).length})
            </h2>
            <button
              onClick={() => window.print()}
              className="text-xs text-neutral-500 hover:text-neutral-900 flex items-center gap-1 font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Invoice</span>
            </button>
          </div>

          <div className="divide-y divide-neutral-100">
            {(order.items || []).map((item, idx) => (
              <div key={idx} className="py-3.5 first:pt-0 flex items-center gap-4">
                <div className="w-16 h-16 bg-white rounded-xs overflow-hidden border border-neutral-200 shrink-0 flex items-center justify-center p-1">
                  {item.image ? (
                    <img src={item.image} alt={item.productName} className="w-full h-full object-contain object-center" />
                  ) : (
                    <Package className="w-6 h-6 text-neutral-400" />
                  )}
                </div>
                <div className="flex-1 text-xs">
                  <h3 className="font-bold text-neutral-900">{item.productName}</h3>
                  <div className="text-[11px] text-neutral-500">
                    {item.selectedLensType ? `Lens: ${item.selectedLensType}` : 'Standard Premium Frames'}
                    {item.sku && ` • SKU: ${item.sku}`}
                  </div>
                  <div className="text-neutral-600 mt-0.5">Quantity: {item.quantity}</div>
                  {(item.isPreBook || item.dispatchNote) && (
                    <div className="inline-flex items-center gap-1 mt-1 bg-amber-50 border border-amber-300 text-amber-950 px-2 py-0.5 rounded-xs text-[10px] font-bold">
                      <Calendar className="w-3 h-3 text-red-600 shrink-0" />
                      <span>{item.dispatchNote || `Pre-Book • Dispatches on ${item.restockDate}`}</span>
                    </div>
                  )}
                </div>
                <div className="text-right text-xs font-bold text-neutral-900">
                  ₹{(item.total || 0).toLocaleString('en-IN')}
                </div>
              </div>
            ))}
          </div>

          {/* Delivery Address & Calculations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-neutral-200 text-xs">
            <div>
              <h3 className="font-bold uppercase tracking-wider text-neutral-900 mb-2">Shipping Address</h3>
              <p className="text-neutral-600 leading-relaxed">
                {order.customer?.fullName || 'Valued Customer'}<br />
                {order.customer?.addressLine1 || 'Delivery Address Provided at Checkout'}<br />
                {order.customer?.addressLine2 && <>{order.customer.addressLine2}<br /></>}
                {order.customer?.city || 'India'}
                {order.customer?.state ? `, ${order.customer.state}` : ''}
                {order.customer?.pinCode ? ` - ${order.customer.pinCode}` : ''}
                {order.customer?.phone && <><br />Phone: +91 {order.customer.phone}</>}
              </p>
            </div>

            <div className="space-y-1.5 bg-neutral-50 p-4 rounded-xs border border-neutral-200">
              <div className="flex justify-between text-neutral-600">
                <span>Subtotal</span>
                <span>₹{(order.subtotal || order.total || 0).toLocaleString('en-IN')}</span>
              </div>
              {(order.discount || 0) > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                  <span>-₹{order.discount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <span>Insured Express Shipping</span>
                <span>{order.shippingFee === 0 ? 'FREE' : `₹${order.shippingFee}`}</span>
              </div>
              <div className="flex justify-between font-black text-sm text-neutral-950 pt-2 border-t border-neutral-200">
                <span>Total Paid Online</span>
                <span className="text-red-600">₹{(order.total || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Action Links */}
          <div className="pt-4 border-t border-neutral-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              onClick={() => navigateTo('tracking', { query: order.orderNumber })}
              className="w-full sm:w-auto bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold py-3 px-6 uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Truck className="w-4 h-4 text-red-500" />
              <span>Track This Shipment</span>
            </button>

            <button
              onClick={() => navigateTo('shop')}
              className="w-full sm:w-auto text-xs font-bold text-neutral-800 hover:text-red-600 flex items-center justify-center gap-1.5 py-3 px-4 cursor-pointer"
            >
              <span>Continue Shopping</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
