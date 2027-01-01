import React, { useState, useEffect } from 'react';
import type { Order } from '../types.ts';
import {
  ShieldCheck,
  Lock,
  Tag,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  XCircle,
  Eye,
  Upload,
  Calendar
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { getProductRestockInfo } from '../utils/preBook.ts';
import { FactoryDirectSection } from '../components/FactoryDirectSection.tsx';
import { calculateShippingFee } from '../utils/commerceConfig.ts';
import { playTactileClickSound } from '../utils/audio.ts';
import { trackInitiateCheckout, trackPurchase } from '../utils/analytics.ts';
import { compressPrescriptionPhoto } from '../lib/rxCompression.ts';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import {
  upsertCustomerProfile,
  createFirestoreOrder,
  updateOrderPayStatusByTxnid,
  type CompactOrderItem,
  type CompactManualRx
} from '../lib/firestoreStore.ts';
import {
  SignedPowerDropdown,
  PositiveAddDropdown,
  AXIS_OPTIONS,
  PD_OPTIONS,
  isBifocalOrProgressiveLens
} from '../components/OpticalPowerControls.tsx';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi NCR', 'Chandigarh', 'Jammu & Kashmir', 'Ladakh', 'Puducherry'
];

interface SimulatorSession {
  order: Order;
  txnid: string;
  amount: string;
}

export const CheckoutView: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    appliedCoupon,
    applyCouponCode,
    removeCoupon,
    clearCart,
    setLastPlacedOrder,
    navigateTo,
    showToast
  } = useStore();

  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: 'Delhi NCR',
    pinCode: '',
    country: 'India',
    notes: ''
  });

  const [simulatorSession, setSimulatorSession] = useState<SimulatorSession | null>(null);
  const [simProcessing, setSimProcessing] = useState(false);
  const [verifyingReturn, setVerifyingReturn] = useState(false);

  const [couponInput, setCouponInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const hasBifocalOrProgressive = cart.some(item =>
    isBifocalOrProgressiveLens(item.lensAddon?.name || item.selectedLensType, item.lensAddon?.visionType)
  );
  const drawerRx = cart.find(item => item.prescription)?.prescription;
  const drawerNearAdd = cart.find(item => item.nearAdd?.odAdd || item.nearAdd?.osAdd)?.nearAdd;

  // Optional Optical Prescription Details (for prescription eyewear / Rx sunglasses)
  const [rxMode, setRxMode] = useState<'later' | 'manual' | 'upload'>('later');
  const [rxManual, setRxManual] = useState({
    odSph: drawerRx?.odSph || '0.00',
    odCyl: drawerRx?.odCyl || '0.00',
    odAxis: drawerRx?.odAxis || '0°',
    odAdd: drawerRx?.odAdd || drawerNearAdd?.odAdd || '',
    osSph: drawerRx?.osSph || '0.00',
    osCyl: drawerRx?.osCyl || '0.00',
    osAxis: drawerRx?.osAxis || '0°',
    osAdd: drawerRx?.osAdd || drawerNearAdd?.osAdd || '',
    pd: drawerRx?.pd || ''
  });
  const [rxPhotoDataUrl, setRxPhotoDataUrl] = useState('');
  const [rxPhotoFileName, setRxPhotoFileName] = useState('');
  const [rxPhotoSizeKb, setRxPhotoSizeKb] = useState<number | null>(null);
  const [rxCompressing, setRxCompressing] = useState(false);

  useEffect(() => {
    if (drawerRx || drawerNearAdd?.odAdd || drawerNearAdd?.osAdd) {
      setRxManual(prev => ({
        ...prev,
        odSph: drawerRx?.odSph || prev.odSph,
        odCyl: drawerRx?.odCyl || prev.odCyl,
        odAxis: drawerRx?.odAxis || prev.odAxis,
        osSph: drawerRx?.osSph || prev.osSph,
        osCyl: drawerRx?.osCyl || prev.osCyl,
        osAxis: drawerRx?.osAxis || prev.osAxis,
        odAdd: drawerRx?.odAdd || drawerNearAdd?.odAdd || prev.odAdd,
        osAdd: drawerRx?.osAdd || drawerNearAdd?.osAdd || prev.osAdd
      }));
    }
  }, [drawerRx, drawerNearAdd?.odAdd, drawerNearAdd?.osAdd]);

  const hasPrescriptionFrame = cart.some(item => {
    const isPlainShades =
      item.product.category?.toLowerCase().includes('sunglass') &&
      (!item.lensAddon || item.lensAddon.id === 'sg-standard' || item.lensAddon.id === 'none');
    return !isPlainShades;
  });

  const shippingFee = calculateShippingFee(cartSubtotal);
  const discountAmount = appliedCoupon ? appliedCoupon.discount : 0;
  const grandTotal = Math.max(0, cartSubtotal - discountAmount + shippingFee);

  // Handle checkout gateway return (?paymentStatus=success|failure&orderId=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const search = new URLSearchParams(window.location.search);
    const paymentStatus = search.get('paymentStatus') || search.get('payuStatus');
    const orderId = search.get('orderId');
    const flow = search.get('flow');
    const invoiceNumber = search.get('invoiceNumber');
    const txnid = search.get('txnid') || invoiceNumber || '';
    const reason = search.get('reason');

    if (!paymentStatus) return;

    try {
      window.history.replaceState({}, '', '/checkout/');
    } catch {}

    if (paymentStatus === 'success' && orderId) {
      setVerifyingReturn(true);
      // Do not mark orders as paid purely from URL query parameters; rely on server-verified payment status.

      const targetKey = orderId || txnid;
      const verifyPromise =
        flow === 'oneapi'
          ? fetch('/api/payments/payu/verify-link', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ orderId, invoiceNumber })
            }).then(async r => {
              const body = await r.json().catch(() => null);
              if (r.ok && body?.verified && body?.order) return body.order as Order;
              throw new Error(body?.error || 'Unable to confirm payment status');
            })
          : fetch(`/api/orders/track/${encodeURIComponent(targetKey || '')}`)
              .then(async r => {
                if (r.ok) {
                  const data = await r.json().catch(() => null);
                  const candidate = Array.isArray(data)
                    ? data[0]
                    : (data && Array.isArray(data.orders) ? data.orders[0] : data);
                  if (candidate && (candidate.id || candidate.orderNumber)) return candidate as Order;
                }
                return null;
              })
              .then(async (ord) => {
                if (ord) return ord;
                const fsKey = txnid || orderId;
                if (fsKey) {
                  try {
                    const snap = await getDoc(doc(db, 'orders', fsKey));
                    if (snap.exists()) {
                      const fsData: any = snap.data();
                      return {
                        id: snap.id,
                        orderNumber: String(fsData.txnid || snap.id),
                        createdAt: new Date().toISOString(),
                        customer: {
                          fullName: String(fsData.custName || 'Valued Customer'),
                          phone: String(fsData.custPhone || ''),
                          email: String(fsData.custEmail || ''),
                          addressLine1: String(fsData.address || ''),
                          city: String(fsData.city || 'India'),
                          state: 'India',
                          pinCode: '',
                          country: 'India'
                        },
                        items: (fsData.items || []).map((it: any) => ({
                          productId: String(it.id || 'prod'),
                          productName: String(it.name || 'Specslook Luxury Eyewear'),
                          price: Number(it.price) || 0,
                          quantity: Number(it.qty) || 1,
                          total: (Number(it.price) || 0) * (Number(it.qty) || 1)
                        })),
                        subtotal: Number(fsData.total) || 0,
                        discount: 0,
                        shippingFee: 0,
                        total: Number(fsData.total) || 0,
                        paymentMethod: 'payu',
                        paymentStatus: 'Paid',
                        paymentTransactionId: String(fsData.txnid || snap.id),
                        orderStatus: 'Confirmed',
                        timeline: [
                          { status: 'Confirmed', timestamp: new Date().toISOString(), note: 'Payment verified via PayU' }
                        ]
                      } as Order;
                    }
                  } catch (fsErr) {
                    console.warn('Firestore direct return lookup note:', fsErr);
                  }
                }
                return null;
              });

      verifyPromise
        .then((verifiedOrder: Order | null) => {
          setVerifyingReturn(false);
          if (verifiedOrder && verifiedOrder.id) {
            if (!txnid && verifiedOrder.paymentTransactionId) {
              updateOrderPayStatusByTxnid(verifiedOrder.paymentTransactionId, 'paid').catch(() => {});
            }
            try {
              trackPurchase(verifiedOrder);
            } catch {}
            playTactileClickSound();
            clearCart();
            setLastPlacedOrder(verifiedOrder);
            showToast('Payment verified & order confirmed!');
            navigateTo('confirmation', { orderId: verifiedOrder.id });
          } else {
            setErrorMessage('Payment succeeded, but we could not load your order summary. Check Order Tracking.');
          }
        })
        .catch((err: any) => {
          setVerifyingReturn(false);
          setErrorMessage(err?.message || 'Unable to verify payment status right now. Please check Order Tracking.');
        });
    } else if (paymentStatus === 'failure') {
      if (txnid) {
        updateOrderPayStatusByTxnid(txnid, 'failed').catch(err =>
          console.warn('Firestore payStatus failed update note:', err)
        );
      }
      setErrorMessage(
        reason
          ? `Payment was not completed: ${reason}. Please try again.`
          : 'Payment was cancelled or declined. Please try again.'
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    if (cart && cart.length > 0) {
      try {
        trackInitiateCheckout(cart, grandTotal, appliedCoupon?.code);
      } catch (err) {
        console.warn('trackInitiateCheckout error:', err);
      }
    }
  }, []);

  if (verifyingReturn) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 animate-spin text-red-600 mb-3" />
        <h2 className="text-lg font-bold text-neutral-900 mb-1">Verifying Payment</h2>
        <p className="text-xs text-neutral-500">Confirming transaction with Specslook server...</p>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-4">
        <h2 className="text-xl font-bold text-neutral-900 mb-2">Your Shopping Bag is empty</h2>
        <p className="text-xs text-neutral-500 mb-6">Please add frames to your cart before proceeding to checkout.</p>
        <button
          onClick={() => navigateTo('shop')}
          className="bg-neutral-900 text-white text-xs font-bold py-3 px-6 uppercase tracking-wider hover:bg-red-600 transition-colors"
        >
          Explore Eyewear Collection
        </button>
      </div>
    );
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = await applyCouponCode(couponInput.trim());
    if (res.success) {
      setCouponInput('');
    } else {
      setErrorMessage(res.message);
    }
  };

  const validateForm = () => {
    if (!formData.fullName.trim()) return 'Please enter your full legal name';
    if (!formData.phone.trim() || formData.phone.replace(/[^0-9]/g, '').length < 10) {
      return 'Please enter a valid 10-digit mobile number for delivery coordination';
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      return 'Please enter a valid email address for your order invoice';
    }
    if (!formData.addressLine1.trim()) return 'Please enter your delivery street address / flat number';
    if (!formData.city.trim()) return 'Please enter your city';
    if (!formData.pinCode.trim() || formData.pinCode.trim().length < 6) {
      return 'Please enter a valid 6-digit PIN code';
    }
    return null;
  };

  const submitPayUHostedForm = (actionUrl: string, params: Record<string, string>) => {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = actionUrl;
    form.style.display = 'none';

    Object.entries(params).forEach(([key, value]) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = value ?? '';
      form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();
  };

  const buildOrderPayload = () => ({
    customer: {
      fullName: formData.fullName,
      phone: formData.phone,
      email: formData.email,
      addressLine1: formData.addressLine1,
      addressLine2: formData.addressLine2,
      city: formData.city,
      state: formData.state,
      pinCode: formData.pinCode,
      country: formData.country
    },
    items: cart.map(item => {
      const itemUnitPrice = (Number(item.product?.salePrice) || Number(item.product?.price) || 0) + (Number(item.lensAddon?.price) || 0);
      const restockInfo = getProductRestockInfo(item.product);
      const itemIsPreBook = Boolean(item.isPreBook || restockInfo.isPreBook);
      const itemRestockDate = item.restockDate || (itemIsPreBook ? restockInfo.restockLabel : undefined);
      const itemDispatchNote = item.dispatchNote || (itemIsPreBook ? restockInfo.dispatchNote : undefined);
      return {
        productId: item.productId,
        productName: item.product?.name || 'Specslook Eyewear',
        sku: item.variant?.sku || item.product?.sku,
        variantName: item.variant?.colorName,
        lensAddon: item.lensAddon,
        selectedLensType: item.lensAddon?.name || item.selectedLensType,
        image: item.variant?.images?.[0] || item.product?.images?.[0] || '',
        price: itemUnitPrice,
        quantity: item.quantity,
        total: itemUnitPrice * item.quantity,
        ...(itemIsPreBook
          ? {
              isPreBook: true,
              restockDate: itemRestockDate,
              dispatchNote: itemDispatchNote
            }
          : {})
      };
    }),
    couponCode: appliedCoupon?.code || '',
    couponDiscount: discountAmount || 0,
    expectedTotal: grandTotal
  });

  const handleRxPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');
    setRxCompressing(true);
    try {
      const { dataUrl, byteSize } = await compressPrescriptionPhoto(file);
      setRxPhotoDataUrl(dataUrl);
      setRxPhotoFileName(file.name);
      setRxPhotoSizeKb(Number((byteSize / 1024).toFixed(1)));
      showToast(`Prescription compressed to ${(byteSize / 1024).toFixed(1)} KB`);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to process prescription image.');
      setRxPhotoDataUrl('');
      setRxPhotoFileName('');
      setRxPhotoSizeKb(null);
    } finally {
      setRxCompressing(false);
    }
  };

  const buildCompactFirestorePayload = (): {
    items: CompactOrderItem[];
    latestRx: CompactManualRx | null;
  } => {
    const manualSnapshot: CompactManualRx | null =
      rxMode === 'manual'
        ? {
            od: {
              sph: rxManual.odSph,
              cyl: rxManual.odCyl,
              axis: rxManual.odAxis,
              ...(hasBifocalOrProgressive && rxManual.odAdd ? { add: rxManual.odAdd } : {})
            },
            os: {
              sph: rxManual.osSph,
              cyl: rxManual.osCyl,
              axis: rxManual.osAxis,
              ...(hasBifocalOrProgressive && rxManual.osAdd ? { add: rxManual.osAdd } : {})
            },
            pd: rxManual.pd || ''
          }
        : null;

    const compactItems: CompactOrderItem[] = cart.map(item => {
      const isPlainShades =
        item.product.category?.toLowerCase().includes('sunglass') &&
        (!item.lensAddon || item.lensAddon.id === 'sg-standard' || item.lensAddon.id === 'none');
      const itemIsMultifocal = isBifocalOrProgressiveLens(
        item.lensAddon?.name || item.selectedLensType,
        item.lensAddon?.visionType
      );

      let itemRx: CompactOrderItem['rx'] = null;
      if (!isPlainShades && (rxMode === 'manual' || (rxMode === 'upload' && rxPhotoDataUrl))) {
        itemRx = {
          od: manualSnapshot
            ? {
                sph: manualSnapshot.od.sph,
                cyl: manualSnapshot.od.cyl,
                axis: manualSnapshot.od.axis,
                ...(itemIsMultifocal && manualSnapshot.od.add ? { add: manualSnapshot.od.add } : {})
              }
            : { sph: '0.00', cyl: '0.00', axis: '0°' },
          os: manualSnapshot
            ? {
                sph: manualSnapshot.os.sph,
                cyl: manualSnapshot.os.cyl,
                axis: manualSnapshot.os.axis,
                ...(itemIsMultifocal && manualSnapshot.os.add ? { add: manualSnapshot.os.add } : {})
              }
            : { sph: '0.00', cyl: '0.00', axis: '0°' },
          pd: manualSnapshot ? manualSnapshot.pd : '',
          rxPhoto: rxMode === 'upload' ? rxPhotoDataUrl : '',
          rxUrl: ''
        };
      } else if (!isPlainShades && itemIsMultifocal && (item.prescription || (item.nearAdd && (item.nearAdd.odAdd || item.nearAdd.osAdd)))) {
        const odAddVal = item.prescription?.odAdd || item.nearAdd?.odAdd;
        const osAddVal = item.prescription?.osAdd || item.nearAdd?.osAdd;
        itemRx = {
          od: {
            sph: item.prescription?.odSph || '0.00',
            cyl: item.prescription?.odCyl || '0.00',
            axis: item.prescription?.odAxis || '0°',
            ...(odAddVal ? { add: odAddVal } : {})
          },
          os: {
            sph: item.prescription?.osSph || '0.00',
            cyl: item.prescription?.osCyl || '0.00',
            axis: item.prescription?.osAxis || '0°',
            ...(osAddVal ? { add: osAddVal } : {})
          },
          pd: item.prescription?.pd || '',
          rxPhoto: '',
          rxUrl: ''
        };
      }

      return {
        id: item.productId,
        name: item.product.name,
        qty: item.quantity,
        price: (Number(item.product?.salePrice) || Number(item.product?.price) || 0) + (Number(item.lensAddon?.price) || 0),
        lensType: item.lensAddon?.name || item.selectedLensType || 'Standard',
        rx: itemRx
      };
    });

    return { items: compactItems, latestRx: manualSnapshot };
  };

  const handleProceedOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);
    const basePayload = buildOrderPayload();

    try {
      const endpoints = [
        '/api/payments/payu/initiate/',
        '/api/payments/payu/initiate',
        '/api/payu/initiate/',
        '/api/payu/initiate',
        '/api/payu/',
        '/api/payu'
      ];

      let res: Response | null = null;
      let resText = '';
      let data: any = null;

      for (const ep of endpoints) {
        try {
          const attempt = await fetch(ep, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(basePayload)
          });
          if (attempt && (attempt.ok || attempt.status === 201 || attempt.status === 200)) {
            const txt = await attempt.text().catch(() => '');
            try {
              const parsed = JSON.parse(txt);
              if (parsed && (parsed.params || parsed.actionUrl || parsed.mode)) {
                res = attempt;
                resText = txt;
                data = parsed;
                break;
              }
            } catch {}
          }
        } catch {}
      }

      if (!data) {
        // Last-ditch single attempt to capture exact error message if any
        const lastAttempt = await fetch('/api/payments/payu/initiate/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(basePayload)
        }).catch(() => null);

        if (lastAttempt) {
          const txt = await lastAttempt.text().catch(() => '');
          try { data = JSON.parse(txt); } catch {}
        }
      }

      if (!res || !res.ok || !data) {
        setIsSubmitting(false);
        setErrorMessage(data?.error || data?.message || 'Could not initiate payment. Please try again.');
        return;
      }

      const txnId =
        data.params?.txnid ||
        data.txnid ||
        data.invoiceNumber ||
        data.order?.paymentTransactionId ||
        '';

      // Persist deduplicated customer profile & lightweight order into Firestore right before PayU redirect (non-blocking)
      if (txnId) {
        const fullAddress = [formData.addressLine1, formData.addressLine2, formData.state, formData.pinCode]
          .filter(Boolean)
          .join(', ');
        const { items: compactItems, latestRx } = buildCompactFirestorePayload();
        const orderTotal = typeof data.order?.total === 'number' ? data.order.total : grandTotal;

        Promise.all([
          upsertCustomerProfile({
            name: formData.fullName,
            email: formData.email,
            phone: formData.phone,
            address: fullAddress,
            city: formData.city,
            latestRx,
            incrementOrderCount: true
          }).catch(fsErr => console.warn('Firestore customer profile upsert note:', fsErr)),
          createFirestoreOrder({
            txnid: txnId,
            custPhone: formData.phone,
            custName: formData.fullName,
            custEmail: formData.email,
            address: fullAddress,
            city: formData.city,
            items: compactItems,
            total: orderTotal
          }).catch(fsErr => console.warn('Firestore order create note:', fsErr))
        ]).catch(() => {});
      }

      if (data.mode === 'hosted' && data.actionUrl && data.params) {
        submitPayUHostedForm(data.actionUrl, data.params);
        return;
      }

      if (data.mode === 'redirect' && data.redirectUrl) {
        window.location.assign(data.redirectUrl);
        return;
      }

      if (data.mode === 'simulator' && data.order && data.txnid) {
        setIsSubmitting(false);
        setSimulatorSession({
          order: data.order,
          txnid: data.txnid,
          amount: data.amount || String(data.order.total)
        });
        return;
      }

      setIsSubmitting(false);
      setErrorMessage('Unexpected payment response. Please try again.');
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMessage(err.message || 'Unable to connect to payment service. Please try again.');
    }
  };

  const handleSimulateOutcome = async (outcome: 'success' | 'failure') => {
    if (!simulatorSession) return;
    setSimProcessing(true);

    try {
      const res = await fetch('/api/payments/payu/simulate-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: simulatorSession.order.id,
          txnid: simulatorSession.txnid,
          outcome
        })
      });

      const data = await res.json().catch(() => null);
      await updateOrderPayStatusByTxnid(
        simulatorSession.txnid,
        outcome === 'success' ? 'paid' : 'failed'
      ).catch(err => console.warn('Firestore simulator payStatus sync note:', err));

      setSimProcessing(false);
      setSimulatorSession(null);

      if (outcome === 'success' && data?.order) {
        try {
          trackPurchase(data.order);
        } catch {}
        playTactileClickSound();
        clearCart();
        setLastPlacedOrder(data.order);
        showToast('Test payment completed & order confirmed!');
        navigateTo('confirmation', { orderId: data.order.id });
      } else {
        setErrorMessage('Simulated payment was cancelled. Please retry payment to complete your order.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err: any) {
      setSimProcessing(false);
      setSimulatorSession(null);
      setErrorMessage(err.message || 'Simulator verification failed. Please retry.');
    }
  };

  return (
    <div className="bg-neutral-50 min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back and Security Pill */}
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={() => navigateTo('shop')}
            className="text-xs font-semibold text-neutral-600 hover:text-neutral-950 flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Eyewear Gallery</span>
          </button>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-xs border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>256-Bit Encrypted Checkout</span>
          </div>
        </div>

        {errorMessage && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleProceedOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Delivery Details (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Customer & Delivery Address Card */}
            <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
                <h2 className="font-extrabold text-sm uppercase tracking-wider text-neutral-900">
                  Delivery Information
                </h2>
                <span className="text-[11px] text-neutral-400 font-medium">Pan-India Express Service</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Full Legal Name *</label>
                <input
                  type="text"
                  required
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  placeholder="e.g. Honey Gogia"
                  className="w-full text-xs p-3 border border-neutral-300 focus:outline-none focus:border-neutral-900 font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Mobile Phone (For Order Updates &amp; Delivery) *</label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-xs text-neutral-400 font-bold">+91</span>
                    <input
                      type="tel"
                      required
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="98123 45678"
                      className="w-full text-xs p-3 pl-12 border border-neutral-300 focus:outline-none focus:border-neutral-900 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Email Address (For Digital Invoice) *</label>
                  <input
                    type="email"
                    required
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="honey@example.com"
                    className="w-full text-xs p-3 border border-neutral-300 focus:outline-none focus:border-neutral-900 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Street Address, House/Flat No., Building *</label>
                <input
                  type="text"
                  required
                  name="addressLine1"
                  value={formData.addressLine1}
                  onChange={handleInputChange}
                  placeholder="e.g. Flat 402, Signature Tower, Golf Course Road"
                  className="w-full text-xs p-3 border border-neutral-300 focus:outline-none focus:border-neutral-900 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Locality, Landmark, Area (Optional)</label>
                <input
                  type="text"
                  name="addressLine2"
                  value={formData.addressLine2}
                  onChange={handleInputChange}
                  placeholder="Near Cyber City Metro Station"
                  className="w-full text-xs p-3 border border-neutral-300 focus:outline-none focus:border-neutral-900 font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    placeholder="Gurugram"
                    className="w-full text-xs p-3 border border-neutral-300 focus:outline-none focus:border-neutral-900 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">State *</label>
                  <select
                    name="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    className="w-full text-xs p-3 border border-neutral-300 focus:outline-none focus:border-neutral-900 font-medium bg-white"
                  >
                    {INDIAN_STATES.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">PIN Code *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    name="pinCode"
                    value={formData.pinCode}
                    onChange={handleInputChange}
                    placeholder="122002"
                    className="w-full text-xs p-3 border border-neutral-300 focus:outline-none focus:border-neutral-900 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Delivery Notes / Landmark Instructions (Optional)</label>
                <textarea
                  name="notes"
                  rows={2}
                  value={formData.notes}
                  onChange={handleInputChange}
                  placeholder="Special instructions for courier delivery agent..."
                  className="w-full text-xs p-3 border border-neutral-300 focus:outline-none focus:border-neutral-900 font-medium resize-none"
                />
              </div>
            </div>

            {/* Optional Optical Prescription Card */}
            {hasPrescriptionFrame && (
              <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-red-600" />
                    <h2 className="font-extrabold text-sm uppercase tracking-wider text-neutral-900">
                      Optical Prescription (Optional)
                    </h2>
                  </div>
                  <span className="text-[11px] text-neutral-500 font-medium">Share now or after checkout</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setRxMode('later')}
                    className={`p-3 border rounded-xs text-left font-bold cursor-pointer transition-colors ${
                      rxMode === 'later'
                        ? 'border-neutral-950 bg-neutral-900 text-white'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    <span className="block">Share Power Post-Checkout</span>
                    <span className={`block text-[10px] font-medium mt-0.5 ${rxMode === 'later' ? 'text-neutral-300' : 'text-neutral-500'}`}>
                      Preselected • Share after order
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRxMode('manual')}
                    className={`p-3 border rounded-xs text-left font-bold cursor-pointer transition-colors ${
                      rxMode === 'manual'
                        ? 'border-neutral-950 bg-neutral-900 text-white'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    <span className="block">Select Power</span>
                    <span className={`block text-[10px] font-medium mt-0.5 ${rxMode === 'manual' ? 'text-neutral-300' : 'text-neutral-500'}`}>
                      {hasBifocalOrProgressive ? 'SPH / CYL / ADD (optional)' : 'SPH / CYL (optional)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRxMode('upload')}
                    className={`p-3 border rounded-xs text-left font-bold cursor-pointer transition-colors ${
                      rxMode === 'upload'
                        ? 'border-neutral-950 bg-neutral-900 text-white'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    <span className="block">Doctor's Prescription</span>
                    <span className={`block text-[10px] font-medium mt-0.5 ${rxMode === 'upload' ? 'text-neutral-300' : 'text-neutral-500'}`}>
                      Upload slip photo (optional)
                    </span>
                  </button>
                </div>

                {rxMode === 'later' && (
                  <p className="text-[11px] text-neutral-600 bg-amber-50/70 border border-amber-200 px-3 py-2 rounded-xs">
                    No prescription required right now. After completing your order, you can share your power by selecting numbers, uploading your doctor's prescription, or booking an eye exam.
                  </p>
                )}

                {rxMode === 'manual' && (
                  <div className="bg-neutral-50 border border-neutral-200 p-4 rounded-xs space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="bg-white p-3.5 border border-neutral-200 rounded-xs space-y-2.5">
                        <span className="font-black text-[11px] uppercase text-neutral-900 block">Right Eye (OD)</span>
                        <div className="space-y-2">
                          <div>
                            <label className="block text-[10px] font-bold text-neutral-500 mb-0.5">
                              Sphere (SPH) — Sign &amp; Power
                            </label>
                            <SignedPowerDropdown
                              type="sph"
                              value={rxManual.odSph}
                              onChange={val => setRxManual(prev => ({ ...prev, odSph: val }))}
                              ariaLabelPrefix="Right Eye SPH"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-neutral-500 mb-0.5">
                              Cylinder (CYL) — Sign &amp; Power
                            </label>
                            <SignedPowerDropdown
                              type="cyl"
                              value={rxManual.odCyl}
                              onChange={val => setRxManual(prev => ({ ...prev, odCyl: val }))}
                              ariaLabelPrefix="Right Eye CYL"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-neutral-500 mb-0.5">AXIS</label>
                            <select
                              value={rxManual.odAxis}
                              onChange={e => setRxManual(prev => ({ ...prev, odAxis: e.target.value }))}
                              className="w-full p-2 border border-neutral-300 rounded-xs font-mono text-xs font-bold bg-white text-neutral-900"
                            >
                              {AXIS_OPTIONS.map(opt => (
                                <option key={`co-od-axis-${opt}`} value={opt}>{opt}</option>
                              ))}
                            </select>
                          </div>
                          {hasBifocalOrProgressive && (
                            <div>
                              <label className="block text-[10px] font-bold text-blue-800 mb-0.5">
                                Near Vision ADD — Always Positive (+)
                              </label>
                              <PositiveAddDropdown
                                value={rxManual.odAdd}
                                onChange={val => setRxManual(prev => ({ ...prev, odAdd: val }))}
                                allowDefer
                                deferLabel="Optional / Leave Blank"
                                ariaLabelPrefix="Right Eye Near ADD"
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="bg-white p-3.5 border border-neutral-200 rounded-xs space-y-2.5">
                        <span className="font-black text-[11px] uppercase text-neutral-900 block">Left Eye (OS)</span>
                        <div className="space-y-2">
                          <div>
                            <label className="block text-[10px] font-bold text-neutral-500 mb-0.5">
                              Sphere (SPH) — Sign &amp; Power
                            </label>
                            <SignedPowerDropdown
                              type="sph"
                              value={rxManual.osSph}
                              onChange={val => setRxManual(prev => ({ ...prev, osSph: val }))}
                              ariaLabelPrefix="Left Eye SPH"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-neutral-500 mb-0.5">
                              Cylinder (CYL) — Sign &amp; Power
                            </label>
                            <SignedPowerDropdown
                              type="cyl"
                              value={rxManual.osCyl}
                              onChange={val => setRxManual(prev => ({ ...prev, osCyl: val }))}
                              ariaLabelPrefix="Left Eye CYL"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-neutral-500 mb-0.5">AXIS</label>
                            <select
                              value={rxManual.osAxis}
                              onChange={e => setRxManual(prev => ({ ...prev, osAxis: e.target.value }))}
                              className="w-full p-2 border border-neutral-300 rounded-xs font-mono text-xs font-bold bg-white text-neutral-900"
                            >
                              {AXIS_OPTIONS.map(opt => (
                                <option key={`co-os-axis-${opt}`} value={opt}>{opt}</option>
                              ))}
                            </select>
                          </div>
                          {hasBifocalOrProgressive && (
                            <div>
                              <label className="block text-[10px] font-bold text-blue-800 mb-0.5">
                                Near Vision ADD — Always Positive (+)
                              </label>
                              <PositiveAddDropdown
                                value={rxManual.osAdd}
                                onChange={val => setRxManual(prev => ({ ...prev, osAdd: val }))}
                                allowDefer
                                deferLabel="Optional / Leave Blank"
                                ariaLabelPrefix="Left Eye Near ADD"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="max-w-xs">
                      <label className="block text-[10px] font-bold text-neutral-600 uppercase mb-1">
                        Pupillary Distance (PD) — Optional
                      </label>
                      <select
                        value={rxManual.pd}
                        onChange={e => setRxManual(prev => ({ ...prev, pd: e.target.value }))}
                        className="w-full p-2 border border-neutral-300 rounded-xs font-mono text-xs font-bold bg-white text-neutral-900"
                      >
                        <option value="">Optional / Not Sure (Skip)</option>
                        {PD_OPTIONS.map(opt => (
                          <option key={`co-pd-${opt}`} value={opt}>{opt}</option>
                        ))}
                      </select>
                      <p className="text-[10px] text-neutral-500 mt-1">
                        Leave blank if unsure — you can still complete your order without filling PD or power.
                      </p>
                    </div>
                  </div>
                )}

                {rxMode === 'upload' && (
                  <div className="bg-neutral-50 border border-neutral-200 p-4 rounded-xs space-y-3 text-xs">
                    <label className="block border-2 border-dashed border-neutral-300 hover:border-neutral-500 bg-white rounded-xs p-4 text-center cursor-pointer transition-colors">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleRxPhotoChange}
                        className="hidden"
                      />
                      <div className="flex flex-col items-center justify-center gap-1.5">
                        {rxCompressing ? (
                          <Loader2 className="w-6 h-6 animate-spin text-red-600" />
                        ) : (
                          <Upload className="w-6 h-6 text-neutral-400" />
                        )}
                        <span className="font-bold text-neutral-900">
                          {rxCompressing
                            ? 'Compressing prescription photo...'
                            : rxPhotoFileName || 'Click to upload prescription slip photo'}
                        </span>
                        <span className="text-[11px] text-neutral-500">
                          Auto-optimized grayscale (&lt; 60 KB) for optometrist review
                        </span>
                      </div>
                    </label>

                    {rxPhotoDataUrl && (
                      <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 p-2.5 rounded-xs">
                        <img
                          src={rxPhotoDataUrl}
                          alt="Compressed prescription preview"
                          className="w-14 h-14 object-cover border border-emerald-300 rounded-xs bg-white shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-emerald-950 truncate">{rxPhotoFileName}</div>
                          <div className="text-[11px] text-emerald-800">
                            Ready ({rxPhotoSizeKb} KB grayscale JPEG)
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Order Summary & Placement (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white p-6 border border-neutral-200 rounded-xs shadow-xs space-y-4">
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-neutral-900 pb-3 border-b border-neutral-200">
                Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)} Items)
              </h3>

              {/* Items List */}
              <div className="max-h-64 overflow-y-auto divide-y divide-neutral-100 pr-1 space-y-3">
                {cart.map((item, idx) => {
                  const unitPrice = (Number(item.product?.salePrice) || Number(item.product?.price) || 0) + (Number(item.lensAddon?.price) || 0);
                  const itemImage = item.product.images?.[0] || 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80';
                  return (
                    <div key={idx} className="pt-3 first:pt-0 flex items-center gap-3">
                      <div className="w-14 h-14 bg-white rounded-xs overflow-hidden border border-neutral-200 shrink-0 flex items-center justify-center p-0.5">
                        <img
                          src={itemImage}
                          alt={item.product.name}
                          className="w-full h-full object-contain object-center"
                        />
                      </div>
                      <div className="flex-1 text-xs">
                        <h4 className="font-bold text-neutral-900 line-clamp-1">{item.product.name}</h4>
                        <div className="text-[11px] text-neutral-500">
                          Qty: {item.quantity}
                        </div>
                        {item.lensAddon && (
                          <div className="text-[10px] text-neutral-600 font-medium mt-0.5">
                            Lens: {item.lensAddon.name} {item.lensAddon.price > 0 ? `(+₹${item.lensAddon.price})` : ''}
                          </div>
                        )}
                        {item.prescription && (item.prescription.odSph || item.prescription.osSph || item.prescription.odCyl || item.prescription.osCyl) && (
                          <div className="text-[10px] text-neutral-800 font-mono font-bold mt-0.5">
                            Dist: OD {item.prescription.odSph || '0.00'}{item.prescription.odCyl && item.prescription.odCyl !== '0.00' ? `/${item.prescription.odCyl}×${item.prescription.odAxis || '0°'}` : ''} · OS {item.prescription.osSph || '0.00'}{item.prescription.osCyl && item.prescription.osCyl !== '0.00' ? `/${item.prescription.osCyl}×${item.prescription.osAxis || '0°'}` : ''}
                          </div>
                        )}
                        {item.nearAdd && (item.nearAdd.odAdd || item.nearAdd.osAdd) && (
                          <div className="text-[10px] text-blue-800 font-mono font-bold mt-0.5">
                            Near ADD: OD {item.nearAdd.odAdd || '-'} / OS {item.nearAdd.osAdd || '-'}
                          </div>
                        )}
                        {(item.isPreBook || item.product.stock <= 0) && (
                          <div className="text-[10px] text-amber-950 bg-amber-50 border border-amber-300 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs mt-1 font-bold">
                            <Calendar className="w-2.5 h-2.5 text-red-600 shrink-0" />
                            <span>
                              Pre-Book &bull; Dispatch on {item.restockDate || getProductRestockInfo(item.product).restockLabel}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="text-right text-xs font-bold text-neutral-900">
                        ₹{(unitPrice * item.quantity).toLocaleString('en-IN')}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Coupon Field */}
              <div className="pt-3 border-t border-neutral-200">
                {appliedCoupon ? (
                  <div className="bg-emerald-50 border border-emerald-200 p-2.5 rounded-xs flex items-center justify-between text-xs text-emerald-900">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <Tag className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Code: {appliedCoupon.code}</span>
                      <span className="font-bold">(-₹{appliedCoupon.discount.toLocaleString('en-IN')})</span>
                    </div>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-neutral-500 hover:text-red-600 text-[11px] font-bold underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Discount Code (e.g. SPECS27)"
                      className="flex-1 text-xs p-2.5 border border-neutral-300 focus:outline-none focus:border-neutral-900 font-medium uppercase"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="bg-neutral-900 hover:bg-neutral-950 text-white text-xs font-bold px-4 uppercase tracking-wider cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                )}
              </div>

              {/* Price Calculation Breakdown */}
              <div className="pt-3 border-t border-neutral-200 space-y-2 text-xs text-neutral-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-neutral-900">₹{cartSubtotal.toLocaleString('en-IN')}</span>
                </div>
                {appliedCoupon && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Coupon Discount ({appliedCoupon.code})</span>
                    <span>-₹{appliedCoupon.discount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Insured Express Shipping</span>
                  <span className="font-semibold">
                    {shippingFee === 0 ? (
                      <span className="text-emerald-700 uppercase font-bold">FREE</span>
                    ) : (
                      `₹${shippingFee}`
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-base font-black text-neutral-950 pt-2 border-t border-neutral-200">
                  <span>Total Payable</span>
                  <span className="text-lg text-red-600 font-black">
                    ₹{grandTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {(() => {
                const preBookItems = cart.filter(item => item.isPreBook || item.product.stock <= 0);
                if (preBookItems.length === 0) return null;
                const restockLabel =
                  preBookItems[0].restockDate || getProductRestockInfo(preBookItems[0].product).restockLabel;
                return (
                  <div className="bg-amber-50 border border-amber-300 p-3 rounded-xs flex items-start gap-2.5 text-[11px] text-amber-950">
                    <Calendar className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <div className="leading-snug">
                      <span className="font-black uppercase tracking-wider block text-[10px] text-red-700">
                        Pre-Book Dispatch Note
                      </span>
                      <span>
                        Full payment &amp; shipping details are collected today to reserve your order. Your pre-booked item(s) will be dispatched on <strong>{restockLabel}</strong>.
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* Submit CTA */}
              <button
                id="checkout-place-order-button"
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-extrabold text-sm py-4 px-6 uppercase tracking-widest transition-colors shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing Payment...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-white" />
                    <span>Pay ₹{grandTotal.toLocaleString('en-IN')}</span>
                  </>
                )}
              </button>

              <div className="pt-2 text-[11px] text-neutral-500 space-y-1 text-center">
                <p>100% Genuine Eyewear • Easy Returns • Up to 1-Year Warranty</p>
              </div>
              <FactoryDirectSection variant="checkout" />
            </div>
          </div>
        </form>
      </div>

      {/* Test Simulator Modal (only shown when live gateway keys are not active) */}
      {simulatorSession && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-xs border border-neutral-200 shadow-2xl overflow-hidden">
            <div className="bg-neutral-950 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="bg-emerald-500 text-neutral-950 font-black text-xs px-2 py-0.5 rounded-xs">SL</span>
                <span className="font-bold text-sm uppercase tracking-wider">Test Checkout Simulator</span>
              </div>
              <span className="text-[10px] font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 rounded-xs">
                Setup Mode
              </span>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-neutral-50 border border-neutral-200 p-4 rounded-xs space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Merchant</span>
                  <span className="font-bold text-neutral-900">Specslook Official Store</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Order Reference</span>
                  <span className="font-mono font-bold text-neutral-900">{simulatorSession.order.orderNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Transaction ID</span>
                  <span className="font-mono font-semibold text-neutral-700">{simulatorSession.txnid}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-neutral-200 text-sm">
                  <span className="font-bold text-neutral-900">Payable Amount</span>
                  <span className="font-black text-red-600">₹{Number(simulatorSession.amount).toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  disabled={simProcessing}
                  onClick={() => handleSimulateOutcome('success')}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-xs font-extrabold py-3.5 px-4 uppercase tracking-wider rounded-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  {simProcessing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>Simulate Successful Payment</span>
                </button>

                <button
                  type="button"
                  disabled={simProcessing}
                  onClick={() => handleSimulateOutcome('failure')}
                  className="w-full bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs font-bold py-3 px-4 uppercase tracking-wider rounded-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Simulate Payment Cancelled / Failed</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
