import React, { useEffect, useState } from 'react';
import { X, Bell, Calendar, CheckCircle2, AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import type { Product } from '../types.ts';

interface PreBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  initialLensName?: string;
  initialQuantity?: number;
  restockLabel?: string;
}

export const PreBookModal: React.FC<PreBookModalProps> = ({
  isOpen,
  onClose,
  product,
  initialLensName = 'Standard Frame / Demo Lenses',
  initialQuantity = 1,
  restockLabel = '1/1/27 - New Year Fest'
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [quantity, setQuantity] = useState(Math.min(5, Math.max(1, initialQuantity || 1)));
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [referenceId, setReferenceId] = useState('');
  const [emailSent, setEmailSent] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setQuantity(Math.min(5, Math.max(1, initialQuantity || 1)));
      setStatus('idle');
      setErrorMsg('');
      setReferenceId('');
      setEmailSent(false);
    }
  }, [isOpen, initialQuantity, product.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, '');

    if (trimmedName.length < 2) {
      setStatus('error');
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (phoneDigits.length < 10) {
      setStatus('error');
      setErrorMsg('Please enter a valid 10-digit phone or WhatsApp number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setStatus('error');
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setStatus('submitting');
    setErrorMsg('');

    try {
      const res = await fetch('/api/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'prebook',
          name: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          productId: product.id,
          productName: product.name,
          lensOption: initialLensName,
          quantity,
          restockLabel
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Could not confirm your pre-booking. Please try again.');
      }
      setReferenceId(data.referenceId || '');
      setEmailSent(Boolean(data.customerEmailSent));
      setStatus('success');
    } catch (err: any) {
      setStatus('error');
      setErrorMsg(err?.message || 'Unable to submit pre-booking right now. Please try again.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prebook-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-md border border-neutral-200 rounded-xs shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-neutral-950 text-white px-5 py-4 flex items-start justify-between gap-3 border-b-2 border-red-600">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-amber-400">
              <Bell className="w-3.5 h-3.5" />
              <span>Priority Pre-Booking</span>
            </div>
            <h2 id="prebook-modal-title" className="text-base sm:text-lg font-black uppercase tracking-tight mt-0.5">
              Reserve Your Pair
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pre-Book Modal"
            className="text-neutral-400 hover:text-white p-1 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Product Summary */}
          <div className="flex items-center gap-3 p-3 bg-neutral-50 border border-neutral-200 rounded-xs">
            {product.images?.[0] && (
              <img
                src={product.images[0]}
                alt={product.name}
                className="w-16 h-12 object-contain bg-white border border-neutral-200 p-1 shrink-0 mix-blend-multiply"
              />
            )}
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-neutral-900 truncate">{product.name}</p>
              <p className="text-[11px] text-neutral-600 truncate">{initialLensName}</p>
              <p className="text-[10px] font-bold text-red-600 flex items-center gap-1 mt-0.5">
                <Calendar className="w-3 h-3 shrink-0" />
                <span>Restock: {restockLabel}</span>
              </p>
            </div>
          </div>

          {status === 'success' ? (
            <div className="space-y-4 text-center py-2">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-black uppercase tracking-tight text-neutral-900">
                  Pre-Booking Confirmed
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {emailSent
                    ? `We’ve reserved your priority slot and sent confirmation details to ${email.trim()}.`
                    : 'We’ve reserved your priority slot. Our optical concierge will contact you before the public restock.'}
                </p>
                {referenceId && (
                  <p className="inline-block bg-neutral-100 border border-neutral-300 px-3 py-1 text-[11px] font-mono font-bold text-neutral-900 mt-1">
                    Ref ID: {referenceId}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full bg-neutral-950 hover:bg-red-600 text-white text-xs font-black uppercase tracking-widest py-3 transition-colors rounded-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={status === 'submitting'}
                  placeholder="Enter your full name"
                  className="w-full text-xs px-3 py-2.5 border border-neutral-300 focus:outline-none focus:border-neutral-950 font-medium disabled:opacity-60"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={status === 'submitting'}
                    placeholder="10-digit mobile number"
                    className="w-full text-xs px-3 py-2.5 border border-neutral-300 focus:outline-none focus:border-neutral-950 font-medium disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1">
                    Quantity
                  </label>
                  <select
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    disabled={status === 'submitting'}
                    className="w-full text-xs px-3 py-2.5 border border-neutral-300 bg-white focus:outline-none focus:border-neutral-950 font-bold disabled:opacity-60"
                  >
                    {[1, 2, 3, 4, 5].map((q) => (
                      <option key={q} value={q}>
                        {q} {q === 1 ? 'Pair' : 'Pairs'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={status === 'submitting'}
                  placeholder="you@example.com"
                  className="w-full text-xs px-3 py-2.5 border border-neutral-300 focus:outline-none focus:border-neutral-950 font-medium disabled:opacity-60"
                />
              </div>

              {status === 'error' && errorMsg && (
                <p className="text-[11px] font-semibold text-red-600 flex items-start gap-1.5 bg-red-50 border border-red-200 px-3 py-2 rounded-xs">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={status === 'submitting'}
                className="w-full bg-red-600 hover:bg-neutral-950 disabled:bg-neutral-400 text-white text-xs font-black uppercase tracking-widest py-3.5 transition-colors flex items-center justify-center gap-2 rounded-xs cursor-pointer"
              >
                {status === 'submitting' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Reserving Slot...</span>
                  </>
                ) : (
                  <>
                    <Bell className="w-4 h-4" />
                    <span>Confirm Free Pre-Booking</span>
                  </>
                )}
              </button>

              <p className="text-[10px] text-neutral-500 flex items-center justify-center gap-1 pt-0.5">
                <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>Zero upfront charge &bull; Priority access before public restock</span>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
