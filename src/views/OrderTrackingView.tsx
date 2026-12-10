import React, { useState, useEffect, useRef } from 'react';
import { Truck, Search, CheckCircle2, AlertCircle, MapPin, Calendar, ExternalLink, ShieldCheck } from 'lucide-react';
import { doc, getDoc, onSnapshot, type Unsubscribe } from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import { Order, OrderStatus, OrderItem, OrderTimeline } from '../types.ts';
import { useStore } from '../context/StoreContext.tsx';

function formatFirestoreDocToOrder(docId: string, fsData: any): Order {
  const statusStr = String(fsData.status || 'processing').toLowerCase();
  const payStatusStr = String(fsData.payStatus || 'pending').toLowerCase();

  const orderStatusMap: Record<string, OrderStatus> = {
    processing: payStatusStr === 'paid' ? 'Confirmed' : 'Pending',
    lens_fitting: 'Processing',
    shipped: 'Shipped',
    delivered: 'Delivered',
    cancelled: 'Cancelled'
  };
  const orderStatus: OrderStatus = orderStatusMap[statusStr] || (payStatusStr === 'paid' ? 'Confirmed' : 'Pending');

  let createdIso = new Date().toISOString();
  if (fsData.createdAt) {
    if (typeof fsData.createdAt.toDate === 'function') {
      createdIso = fsData.createdAt.toDate().toISOString();
    } else if (typeof fsData.createdAt === 'string') {
      createdIso = fsData.createdAt;
    } else if (typeof fsData.createdAt.seconds === 'number') {
      createdIso = new Date(fsData.createdAt.seconds * 1000).toISOString();
    }
  }

  const estDate = new Date(new Date(createdIso).getTime() + 4 * 86400000).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  const courierName = fsData.courier || (statusStr === 'shipped' ? 'BlueDart Air Express' : undefined);
  const trackingNumber = fsData.tracking || undefined;
  let trackingUrl: string | undefined;

  if (trackingNumber) {
    const cLower = String(courierName || '').toLowerCase();
    if (cLower.includes('bluedart') || cLower.includes('blue dart')) {
      trackingUrl = `https://www.bluedart.com/tracking?trackNumber=${encodeURIComponent(trackingNumber)}`;
    } else if (cLower.includes('delhivery')) {
      trackingUrl = `https://www.delhivery.com/track/package/${encodeURIComponent(trackingNumber)}`;
    } else if (cLower.includes('dtdc')) {
      trackingUrl = 'https://www.dtdc.in/tracking.asp';
    } else {
      trackingUrl = `https://www.google.com/search?q=${encodeURIComponent((courierName || 'courier') + ' tracking ' + trackingNumber)}`;
    }
  }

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

  const timeline: OrderTimeline[] = [
    {
      status: 'Pending',
      timestamp: createdIso,
      note: 'Order placed securely via Specslook Checkout'
    },
    ...(payStatusStr === 'paid' ? [{
      status: 'Confirmed' as OrderStatus,
      timestamp: createdIso,
      note: 'Payment verified successfully via PayU'
    }] : []),
    ...(statusStr === 'lens_fitting' ? [{
      status: 'Processing' as OrderStatus,
      timestamp: new Date().toISOString(),
      note: 'Custom lenses being cut and fitted in optical laboratory'
    }] : []),
    ...(statusStr === 'shipped' || statusStr === 'delivered' ? [{
      status: 'Shipped' as OrderStatus,
      timestamp: new Date().toISOString(),
      note: `Dispatched with ${courierName || 'Express Courier'} (AWB: ${trackingNumber || 'In Transit'})`
    }] : []),
    ...(statusStr === 'delivered' ? [{
      status: 'Delivered' as OrderStatus,
      timestamp: new Date().toISOString(),
      note: 'Package safely delivered to customer address'
    }] : []),
    ...(statusStr === 'cancelled' ? [{
      status: 'Cancelled' as OrderStatus,
      timestamp: new Date().toISOString(),
      note: 'Order was cancelled'
    }] : [])
  ];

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
    subtotal: totalNum,
    discount: 0,
    shippingFee: 0,
    total: totalNum,
    paymentMethod: 'payu',
    paymentStatus: payStatusStr === 'paid' ? 'Paid' : (payStatusStr === 'failed' ? 'Failed' : 'Pending'),
    paymentTransactionId: String(fsData.txnid || docId),
    orderStatus,
    courierName,
    trackingNumber,
    trackingUrl,
    estimatedDeliveryDate: estDate,
    timeline
  };
}

export const OrderTrackingView: React.FC = () => {
  const { viewParams } = useStore();
  const [searchQuery, setSearchQuery] = useState(viewParams.query || '');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const unsubscribeRef = useRef<Unsubscribe | null>(null);

  // Clean up any active Firestore real-time listener on unmount
  useEffect(() => {
    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, []);

  const fetchOrder = async (query: string) => {
    const cleanQuery = (query || '').trim();
    if (!cleanQuery) return;

    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }

    setLoading(true);
    setError('');
    setOrder(null);

    let resolvedOrder: Order | null = null;
    let liveDocId: string | null = null;

    // 1. Direct Firestore lookup (instant real-time sync with database)
    const sanitizedDocId = cleanQuery.replace(/[^a-zA-Z0-9_\-]/g, '');
    const possibleDocIds = Array.from(new Set([
      cleanQuery,
      sanitizedDocId,
      sanitizedDocId.toUpperCase(),
      sanitizedDocId.toLowerCase()
    ])).filter(id => id.length >= 3);

    for (const testId of possibleDocIds) {
      try {
        const snap = await getDoc(doc(db, 'orders', testId));
        if (snap.exists()) {
          resolvedOrder = formatFirestoreDocToOrder(snap.id, snap.data());
          liveDocId = snap.id;
          break;
        }
      } catch (fsErr) {
        // Fall through to server API check
      }
    }

    // 2. Server API lookup (handles phone numbers, seed orders & runtime state)
    if (!resolvedOrder) {
      try {
        const res = await fetch(`/api/orders/track/${encodeURIComponent(cleanQuery)}`);
        if (res.ok) {
          const text = await res.text();
          const data = text ? JSON.parse(text) : null;
          if (data && (data.orderNumber || data.id) && !Array.isArray(data)) {
            resolvedOrder = data as Order;
            if (data.paymentTransactionId || data.id) {
              liveDocId = data.paymentTransactionId || data.id;
            }
          }
        }
      } catch (apiErr) {
        console.warn('API tracking fetch note:', apiErr);
      }
    }

    if (resolvedOrder) {
      setOrder(resolvedOrder);

      // Attach real-time Firestore listener if a doc ID is known, so any admin status updates reflect instantly
      if (liveDocId) {
        try {
          const unsub = onSnapshot(doc(db, 'orders', liveDocId), (liveSnap) => {
            if (liveSnap.exists()) {
              const updated = formatFirestoreDocToOrder(liveSnap.id, liveSnap.data());
              setOrder(updated);
            }
          }, (err) => {
            console.warn('Live order tracking listener note:', err);
          });
          unsubscribeRef.current = unsub;
        } catch {}
      }
    } else {
      setError(`No matching order found for "${cleanQuery}". Please verify your Order Number, Transaction ID, or registered 10-digit mobile number.`);
    }

    setLoading(false);
  };

  useEffect(() => {
    if (viewParams.query) {
      setSearchQuery(viewParams.query);
      fetchOrder(viewParams.query);
    }
  }, [viewParams.query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrder(searchQuery);
  };

  const statusSteps: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

  const getStepStatus = (step: OrderStatus, currentStatus: OrderStatus) => {
    if (currentStatus === 'Cancelled') {
      return step === 'Pending' ? 'completed' : 'cancelled';
    }
    const stepIdx = statusSteps.indexOf(step);
    const currentIdx = statusSteps.indexOf(currentStatus);
    if (stepIdx < currentIdx) return 'completed';
    if (stepIdx === currentIdx) return 'active';
    return 'upcoming';
  };

  return (
    <div className="bg-neutral-50 min-h-screen py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Search Header */}
        <div className="bg-white p-8 border border-neutral-200 rounded-xs shadow-xs mb-8 text-center">
          <div className="w-12 h-12 rounded-full bg-neutral-900 text-white flex items-center justify-center mx-auto mb-3">
            <Truck className="w-6 h-6 text-red-500" />
          </div>
          <div className="text-xs font-extrabold text-red-600 uppercase tracking-widest mb-1 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>REAL-TIME ORDER TRACKING</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase text-neutral-900 tracking-tight">
            Track Your Specslook Shipment
          </h1>
          <p className="text-xs text-neutral-500 mt-1 max-w-md mx-auto mb-6">
            Enter your Order Number (e.g. <span className="font-mono font-bold text-neutral-800">ORD-1001</span>), PayU Transaction ID, or 10-digit registered mobile number.
          </p>

          <form onSubmit={handleSearchSubmit} className="max-w-md mx-auto flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Order Number, Transaction ID, or Phone"
                className="w-full text-xs pl-9 pr-3 py-3 border border-neutral-300 focus:outline-none focus:border-neutral-900 font-medium"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !searchQuery.trim()}
              className="bg-neutral-900 hover:bg-red-600 disabled:bg-neutral-400 text-white text-xs font-bold px-6 uppercase tracking-wider transition-colors cursor-pointer"
            >
              {loading ? 'Locating...' : 'Track'}
            </button>
          </form>

          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xs flex items-center justify-center gap-2 max-w-md mx-auto">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Order Tracking Progress Card */}
        {order && (
          <div className="bg-white p-6 sm:p-8 border border-neutral-200 rounded-xs shadow-xs space-y-8 animate-fadeIn">
            {/* Header info */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-neutral-200 gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-mono font-black text-lg text-neutral-900">{order.orderNumber}</h2>
                  <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-xs ${
                    order.orderStatus === 'Delivered'
                      ? 'bg-emerald-100 text-emerald-800'
                      : order.orderStatus === 'Cancelled'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {order.orderStatus}
                  </span>
                </div>
                <div className="text-xs text-neutral-500 mt-1">
                  Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </div>
              </div>

              <div className="text-left sm:text-right">
                <div className="text-[11px] text-neutral-400 uppercase font-bold">Estimated Delivery</div>
                <div className="text-sm font-extrabold text-neutral-900 flex items-center sm:justify-end gap-1.5 mt-0.5">
                  <Calendar className="w-4 h-4 text-red-600" />
                  <span>{order.estimatedDeliveryDate || '3-5 Business Days'}</span>
                </div>
              </div>
            </div>

            {/* Courier Dispatch Banner */}
            {order.trackingNumber && (
              <div className="bg-neutral-100 p-4 border border-neutral-200 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-neutral-500 block uppercase text-[10px] font-bold">Courier Partner</span>
                  <span className="font-extrabold text-neutral-900 text-sm">
                    {order.courierName || 'BlueDart Air Express'}
                  </span>
                  <div className="text-neutral-600 font-mono text-[11px] mt-0.5">
                    AWB: {order.trackingNumber}
                  </div>
                </div>

                {order.trackingUrl && (
                  <a
                    href={order.trackingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-neutral-900 text-white text-xs font-bold uppercase tracking-wider hover:bg-red-600 transition-colors rounded-xs self-start sm:self-center"
                  >
                    <span>Direct Courier Tracking</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}

            {/* Visual Stepper */}
            <div>
              <h3 className="font-extrabold text-xs uppercase tracking-wider text-neutral-900 mb-6">
                Shipment Milestones
              </h3>

              <div className="grid grid-cols-5 gap-2 relative">
                {statusSteps.map((step, idx) => {
                  const state = getStepStatus(step, order.orderStatus);
                  return (
                    <div key={step} className="flex flex-col items-center text-center">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-colors mb-2 ${
                        state === 'completed'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : state === 'active'
                          ? 'bg-neutral-900 text-white ring-4 ring-neutral-200'
                          : 'bg-neutral-100 text-neutral-400 border border-neutral-300'
                      }`}>
                        {state === 'completed' ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                      </div>
                      <span className={`text-[11px] font-bold uppercase tracking-wider ${
                        state === 'active' ? 'text-red-600 font-black' : state === 'completed' ? 'text-neutral-900' : 'text-neutral-400'
                      }`}>
                        {step}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Timeline Log */}
            {order.timeline && order.timeline.length > 0 && (
              <div className="border-t border-neutral-200 pt-6">
                <h3 className="font-extrabold text-xs uppercase tracking-wider text-neutral-900 mb-4">
                  Activity Log
                </h3>
                <div className="space-y-4">
                  {order.timeline.map((event, idx) => (
                    <div key={idx} className="flex gap-3 text-xs">
                      <div className="w-2 h-2 rounded-full bg-red-600 mt-1.5 shrink-0" />
                      <div>
                        <div className="font-bold text-neutral-900">
                          {event.status}: {event.note || (event as any).message || 'Status updated'}
                        </div>
                        <div className="text-[11px] text-neutral-400">
                          {new Date(event.timestamp).toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Destination Address & Items */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-neutral-200 text-xs">
              <div>
                <h4 className="font-bold uppercase tracking-wider text-neutral-900 mb-2 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-neutral-500" />
                  <span>Destination Address</span>
                </h4>
                <p className="text-neutral-600 leading-relaxed pl-5">
                  {order.customer?.fullName || 'Valued Customer'}<br />
                  {order.customer?.addressLine1 || 'Delivery Address Provided at Checkout'}<br />
                  {order.customer?.addressLine2 && <>{order.customer.addressLine2}<br /></>}
                  {order.customer?.city || 'India'}
                  {order.customer?.state ? `, ${order.customer.state}` : ''}
                  {order.customer?.pinCode ? ` - ${order.customer.pinCode}` : ''}
                </p>
              </div>

              <div>
                <h4 className="font-bold uppercase tracking-wider text-neutral-900 mb-2">
                  Package Contents ({order.items?.length || 0})
                </h4>
                <div className="space-y-2 divide-y divide-neutral-100">
                  {(order.items || []).map((item, i) => (
                    <div key={i} className="pt-2 first:pt-0 flex items-center justify-between">
                      <span className="font-medium text-neutral-900">{item.quantity}x {item.productName}</span>
                      <span className="font-bold text-neutral-800">₹{(item.total || 0).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
