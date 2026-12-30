import React, { useState } from 'react';
import {
  ShieldAlert,
  RotateCcw,
  Video,
  Wrench,
  Ban,
  Scale,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  PackageX,
  Clock,
  FileCheck2,
  Send,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export const ReturnPolicyView: React.FC = () => {
  const { navigateTo, showToast, lastPlacedOrder } = useStore();

  const [orderId, setOrderId] = useState(lastPlacedOrder?.orderNumber || lastPlacedOrder?.id || '');
  const [phone, setPhone] = useState(lastPlacedOrder?.customerPhone || '');
  const [email, setEmail] = useState(lastPlacedOrder?.customerEmail || '');
  const [requestType, setRequestType] = useState<'Return' | 'Exchange'>('Return');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<{
    referenceId: string;
    orderId: string;
    requestType: 'Return' | 'Exchange';
    email: string;
  } | null>(null);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const cleanOrderId = orderId.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();
    const phoneDigits = cleanPhone.replace(/\D/g, '');

    if (cleanOrderId.length < 3) {
      setSubmitError('Please enter your Order ID.');
      return;
    }
    if (phoneDigits.length < 10) {
      setSubmitError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setSubmitError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'return_exchange_request',
          orderId: cleanOrderId,
          phone: cleanPhone,
          email: cleanEmail,
          requestType,
          reason: reason.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Could not submit your request right now. Please try WhatsApp or email info@specslook.com.');
      }
      setSubmittedRef({
        referenceId: data.referenceId || 'SLR-SUBMITTED',
        orderId: cleanOrderId,
        requestType,
        email: cleanEmail,
      });
      showToast(`${requestType} request submitted (${data.referenceId || cleanOrderId})`);
    } catch (err: any) {
      setSubmitError(err?.message || 'Unable to submit request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white min-h-screen pb-24 text-neutral-900">
      {/* Editorial Header */}
      <header className="bg-neutral-950 text-white py-16 sm:py-20 px-4 sm:px-6 lg:px-8 border-b border-neutral-900 text-center">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-red-600/10 border border-red-500/30 text-red-500 text-[11px] font-black uppercase tracking-widest rounded-xs">
            <Scale className="w-3.5 h-3.5" />
            <span>OFFICIAL POLICY CHARTER &bull; SPECSLOOK</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white">
            Return, Exchange &amp; Warranty Policy
          </h1>
          <p className="text-sm sm:text-base text-neutral-400 max-w-2xl mx-auto leading-relaxed font-normal">
            Last Updated: December 2026 &bull; Submit a Return or Exchange request below and review the terms governing all refunds, size swaps, cancellations, and limited manufacturing warranty claims at Specslook.
          </p>
        </div>
      </header>

      {/* Navigation Breadcrumb */}
      <div className="border-b border-neutral-100 bg-neutral-50/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-2 text-xs text-neutral-500 font-medium">
          <button onClick={() => navigateTo('home')} className="hover:text-red-600 transition-colors">
            Home
          </button>
          <span>/</span>
          <span className="text-neutral-900 font-semibold">Return, Exchange &amp; Warranty Policy</span>
        </div>
      </div>

      {/* Main Content Article */}
      <article className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 space-y-12">
        {/* Interactive Return / Exchange Request Mechanism */}
        <section id="return-exchange-request" className="bg-neutral-50 border border-neutral-200 rounded-xs p-6 sm:p-8 shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-neutral-950 text-white text-[10px] font-black uppercase tracking-widest rounded-xs">
                <RotateCcw className="w-3.5 h-3.5 text-red-500" />
                <span>QC RETURN &amp; EXCHANGE DESK</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-neutral-950">
                Raise a Return or Exchange Request
              </h2>
              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                Enter your Order ID, registered phone number, and email address, choose whether you are requesting a <strong>Return</strong> or <strong>Exchange</strong>, and send your request directly to our Gurugram QC verification desk.
              </p>
              <div className="space-y-2 pt-2 text-xs text-neutral-600 border-t border-neutral-200">
                <p>
                  <strong className="text-neutral-900">Mandatory QC Inspection:</strong> All requests remain strictly subject to physical inspection and final approval by the Specslook QC team.
                </p>
                <p>
                  <strong className="text-neutral-900">Transit Damage / Missing Item:</strong> Keep your unedited 360&deg; unboxing video ready to share on WhatsApp (<strong>+91 83688 53448</strong>).
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-xs p-5 sm:p-6">
              {submittedRef ? (
                <div className="bg-emerald-50 border border-emerald-200 p-6 sm:p-8 rounded-xs text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h3 className="font-black text-base uppercase text-emerald-950">
                    {submittedRef.requestType} Request Sent!
                  </h3>
                  <p className="text-xs sm:text-sm text-emerald-900 max-w-md mx-auto leading-relaxed">
                    Your <strong>{submittedRef.requestType}</strong> request for Order{' '}
                    <span className="font-mono font-bold">{submittedRef.orderId}</span> has been dispatched to Specslook&apos;s QC desk
                    {' '}(Ref: <span className="font-mono font-bold">{submittedRef.referenceId}</span>). A confirmation copy has been sent to{' '}
                    <strong>{submittedRef.email}</strong>.
                  </p>
                  <p className="text-[11px] text-emerald-800 max-w-md mx-auto">
                    Our team will review eligibility and contact you after verifying order details and policy compliance.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRef(null);
                      setReason('');
                    }}
                    className="inline-block text-xs font-bold uppercase tracking-wider text-emerald-900 underline pt-2 cursor-pointer"
                  >
                    Submit another request
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRequestSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="ret-order-id" className="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1.5">
                        Order ID *
                      </label>
                      <input
                        id="ret-order-id"
                        type="text"
                        required
                        value={orderId}
                        onChange={(e) => setOrderId(e.target.value)}
                        placeholder="e.g. SL-10245 or Order ID"
                        className="w-full text-xs p-3 border border-neutral-300 focus:outline-none focus:border-neutral-950 font-medium rounded-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="ret-phone" className="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1.5">
                        Phone Number *
                      </label>
                      <input
                        id="ret-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 9876543210"
                        className="w-full text-xs p-3 border border-neutral-300 focus:outline-none focus:border-neutral-950 font-medium rounded-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ret-email" className="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Email Address *
                    </label>
                    <input
                      id="ret-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@domain.com"
                      className="w-full text-xs p-3 border border-neutral-300 focus:outline-none focus:border-neutral-950 font-medium rounded-xs"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Request Type *
                    </span>
                    <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Request Type">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={requestType === 'Return'}
                        onClick={() => setRequestType('Return')}
                        className={`p-3 border text-left rounded-xs transition-all cursor-pointer flex items-center gap-2.5 ${
                          requestType === 'Return'
                            ? 'bg-neutral-950 text-white border-neutral-950 shadow-sm'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-900'
                        }`}
                      >
                        <RotateCcw className={`w-4 h-4 shrink-0 ${requestType === 'Return' ? 'text-red-500' : 'text-neutral-500'}`} />
                        <div>
                          <div className="text-xs font-black uppercase tracking-wider">Return</div>
                          <div className={`text-[10px] ${requestType === 'Return' ? 'text-neutral-300' : 'text-neutral-500'}`}>
                            Refund / Store Credit
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={requestType === 'Exchange'}
                        onClick={() => setRequestType('Exchange')}
                        className={`p-3 border text-left rounded-xs transition-all cursor-pointer flex items-center gap-2.5 ${
                          requestType === 'Exchange'
                            ? 'bg-neutral-950 text-white border-neutral-950 shadow-sm'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-900'
                        }`}
                      >
                        <RefreshCw className={`w-4 h-4 shrink-0 ${requestType === 'Exchange' ? 'text-red-500' : 'text-neutral-500'}`} />
                        <div>
                          <div className="text-xs font-black uppercase tracking-wider">Exchange</div>
                          <div className={`text-[10px] ${requestType === 'Exchange' ? 'text-neutral-300' : 'text-neutral-500'}`}>
                            Size / Frame Swap
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ret-reason" className="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1.5">
                      Reason / Details <span className="text-neutral-400 font-normal">(Optional)</span>
                    </label>
                    <textarea
                      id="ret-reason"
                      rows={2}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Optional note (e.g. frame size issue, alternate model SKU, or unboxing video link)..."
                      className="w-full text-xs p-3 border border-neutral-300 focus:outline-none focus:border-neutral-950 font-medium rounded-xs"
                    />
                  </div>

                  {submitError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xs">
                      {submitError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-neutral-950 hover:bg-red-600 disabled:bg-neutral-400 text-white text-xs font-black py-3.5 px-6 uppercase tracking-widest transition-colors flex items-center justify-center gap-2 shadow-md rounded-xs cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Sending Request...' : `Send ${requestType} Request`}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Quick Highlights Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-neutral-50 border border-neutral-200/80 rounded-xs">
            <ShieldAlert className="w-5 h-5 text-red-600 mb-2" />
            <h4 className="font-bold text-xs uppercase tracking-wider text-neutral-900">Final QC Authority</h4>
            <p className="text-[11px] text-neutral-600 mt-1">
              Every claim undergoes physical Quality Control inspection. Specslook&apos;s decision is final &amp; binding.
            </p>
          </div>
          <div className="p-4 bg-neutral-50 border border-neutral-200/80 rounded-xs">
            <Ban className="w-5 h-5 text-red-600 mb-2" />
            <h4 className="font-bold text-xs uppercase tracking-wider text-neutral-900">Custom Lenses Final</h4>
            <p className="text-[11px] text-neutral-600 mt-1">
              All powered, single-vision, bifocal, progressive &amp; tinted lenses are strictly non-returnable.
            </p>
          </div>
          <div className="p-4 bg-neutral-50 border border-neutral-200/80 rounded-xs">
            <Video className="w-5 h-5 text-red-600 mb-2" />
            <h4 className="font-bold text-xs uppercase tracking-wider text-neutral-900">360&deg; Unboxing Video</h4>
            <p className="text-[11px] text-neutral-600 mt-1">
              Uncut continuous parcel-opening video is mandatory within 48h for transit damage or missing-item claims.
            </p>
          </div>
          <div className="p-4 bg-neutral-50 border border-neutral-200/80 rounded-xs">
            <Wrench className="w-5 h-5 text-red-600 mb-2" />
            <h4 className="font-bold text-xs uppercase tracking-wider text-neutral-900">Factory Defects Only</h4>
            <p className="text-[11px] text-neutral-600 mt-1">
              Limited warranty up to 1 year (SKU-dependent). Zero coverage for drops, bends, scratches, or physical damage.
            </p>
          </div>
        </section>

        {/* Section 1: Absolute Discretion & Non-Liability */}
        <section className="space-y-4 text-neutral-700 leading-relaxed">
          <h2 className="text-xl sm:text-2xl font-black text-neutral-950 uppercase tracking-tight flex items-center gap-2.5">
            <span className="text-red-600 text-sm font-mono">01.</span>
            <span>Sole Discretion, Inspection Clearance &amp; Non-Liability</span>
          </h2>
          <p className="text-sm">
            By placing an order on <strong>https://www.specslook.com</strong> or at any Specslook boutique, you unconditionally agree to the terms of this Return, Exchange &amp; Warranty Policy, read together with our{' '}
            <button onClick={() => navigateTo('terms')} className="text-red-600 underline font-semibold hover:text-red-700">
              Terms &amp; Conditions
            </button>.
          </p>
          <div className="p-4 bg-neutral-950 text-neutral-200 border border-neutral-800 rounded-xs text-sm space-y-2">
            <p className="font-bold uppercase tracking-wider text-xs text-red-400">
              Final &amp; Binding Authority of the Specslook QC Team
            </p>
            <p className="leading-relaxed">
              Every return, exchange, cancellation, store credit, or warranty request is strictly conditional upon physical Quality Control (QC) inspection by the <strong>Specslook inspection team</strong> at our Gurugram facility. The <strong>final and binding decision</strong> on eligibility, product condition, defect classification, deduction amounts, or rejection rests solely with Specslook. If any usage trace, micro-scratch, adjustment mark, physical damage, missing accessory, or policy discrepancy is found, <strong>Specslook reserves the absolute right to reject the request at its sole discretion and shall bear zero liability, obligation, or financial responsibility whatsoever</strong>.
            </p>
          </div>
          <p className="text-sm text-neutral-600">
            Any rejected item will be shipped back to the customer solely upon advance payment of two-way courier &amp; handling charges. Rejected parcels left unclaimed for more than <strong>15 calendar days</strong> from notification shall be forfeited and disposed of by Specslook with zero liability or compensation.
          </p>
        </section>

        {/* Section 2: Return Eligibility & Non-Returnable Categories */}
        <section className="space-y-4 text-neutral-700 leading-relaxed border-t border-neutral-100 pt-8">
          <h2 className="text-xl sm:text-2xl font-black text-neutral-950 uppercase tracking-tight flex items-center gap-2.5">
            <span className="text-red-600 text-sm font-mono">02.</span>
            <span>Return Window, Pristine Condition &amp; Final-Sale Exclusions</span>
          </h2>
          <p className="text-sm">
            Subject to strict compliance with every condition below, customers may submit a return or exchange request for <strong>eligible non-custom, non-discounted items</strong> within <strong>7 calendar days</strong> from the recorded courier delivery timestamp (or within <strong>48 hours</strong> for transit damage / wrong item claims):
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm text-neutral-600">
            <li>
              <strong>100% Factory-Fresh Condition:</strong> Frames must be completely unused, unworn, unwashed, and unaltered (zero temple adjustment, zero nose-pad alteration, and free of sweat, makeup, skin oil, or hairline scratches).
            </li>
            <li>
              <strong>Complete Original Packaging:</strong> All factory tags, temple protective sleeves, tamper seals, original hardshell case, unopened microfiber cloth, magnetic clip-on attachments (all pieces intact), warranty insert, and original tax invoice must accompany the returned unit. Missing any single item automatically voids return eligibility.
            </li>
          </ul>
          <div className="p-4 bg-red-50/70 border border-red-200 rounded-xs space-y-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-red-700 flex items-center gap-1.5">
              <PackageX className="w-4 h-4" />
              <span>Strictly Non-Returnable &amp; Non-Refundable Items (Final Sale)</span>
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-neutral-700">
              <li><strong>All Prescription &amp; Custom Optical Lenses:</strong> Single Vision, Anti-Glare, Blue-Light Cut, Bifocal, Freeform Progressive, High-Index, Photochromic, or custom-tinted lenses fitted to customer power or frame.</li>
              <li><strong>Discounted, Clearance &amp; Promotional Orders:</strong> Any product purchased during flash sales, clearance drops, festive deals, BOGO offers, or with coupon/promo codes or complimentary gift items.</li>
              <li><strong>Pre-Booked &amp; Special Allocation Orders:</strong> Custom restock pre-bookings or specially sourced frame finishes.</li>
              <li><strong>Accessories &amp; Care Products:</strong> Standalone magnetic clip-on attachments, cases, cleaning sprays, cloths, chains, and nose pads.</li>
              <li><strong>Second-Time / Exchanged Orders:</strong> Any item previously exchanged or issued under warranty replacement is strictly final sale.</li>
            </ul>
          </div>
        </section>

        {/* Section 3: Mandatory Uncut Unboxing Video */}
        <section className="space-y-4 text-neutral-700 leading-relaxed border-t border-neutral-100 pt-8">
          <h2 className="text-xl sm:text-2xl font-black text-neutral-950 uppercase tracking-tight flex items-center gap-2.5">
            <span className="text-red-600 text-sm font-mono">03.</span>
            <span>Mandatory 360&deg; Uncut Unboxing Video Requirement</span>
          </h2>
          <p className="text-sm">
            To prevent transit fraud and verify courier handling, <strong>no claim for physical transit damage, missing frame, missing magnetic clip-on, empty box, or incorrect item delivered will be accepted without an unedited 360-degree unboxing video</strong> submitted within <strong>48 hours of delivery</strong>.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm text-neutral-600">
            <li>The video must be recorded in <strong>one continuous, unedited take</strong> without cuts, pauses, speed edits, or camera obstructions.</li>
            <li>It must clearly display all 6 sides of the sealed courier package, the legible shipping label/AWB barcode, and intact tamper-proof Specslook tape before opening.</li>
            <li>Still photographs, post-opening videos, or cropped clips do not constitute valid proof and will result in automatic claim rejection.</li>
          </ul>
        </section>

        {/* Section 4: Exchanges, Store Credit & Logistics Deductions */}
        <section className="space-y-4 text-neutral-700 leading-relaxed border-t border-neutral-100 pt-8">
          <h2 className="text-xl sm:text-2xl font-black text-neutral-950 uppercase tracking-tight flex items-center gap-2.5">
            <span className="text-red-600 text-sm font-mono">04.</span>
            <span>Exchanges, Store Credit &amp; Mandatory Logistics Deductions</span>
          </h2>
          <div className="space-y-3 text-sm text-neutral-600">
            <p>
              <strong>Store Credit / Exchange First Policy:</strong> Approved returns of eligible non-custom products are settled as <strong>Specslook Store Credit (Exchange Voucher)</strong> valid for <strong>90 days</strong> on specslook.com, or a <strong>one-time exchange</strong> for an alternate frame of equal or higher value (price difference payable upfront by customer; no partial cash refund if a lower-priced frame is chosen). Direct monetary refunds are issued strictly at Specslook management&apos;s sole exception discretion.
            </p>
            <p>
              <strong>Non-Refundable Shipping, Handling &amp; Processing Deductions:</strong> Forward shipping, reverse pickup logistics, protective packaging, Cash-on-Delivery (COD) convenience fees, and payment-gateway charges are strictly non-refundable. For every customer-initiated return, exchange, or RTO (Return-to-Origin), a flat logistics &amp; restocking recovery fee of <strong>&#8377;199 to &#8377;350 per unit (or actual two-way courier charges, whichever is higher)</strong> will be deducted from any approved store credit/refund or must be paid prior to replacement dispatch.
            </p>
            <p>
              <strong>Single Exchange Cap:</strong> Each order is eligible for a maximum of <strong>one (1) exchange</strong>. No repeat exchanges or returns are permitted on replacement units.
            </p>
          </div>
        </section>

        {/* Section 5: Cancellations & Custom Optical Orders */}
        <section className="space-y-4 text-neutral-700 leading-relaxed border-t border-neutral-100 pt-8">
          <h2 className="text-xl sm:text-2xl font-black text-neutral-950 uppercase tracking-tight flex items-center gap-2.5">
            <span className="text-red-600 text-sm font-mono">05.</span>
            <span>Order Cancellations &amp; Delivery Refusals (RTO)</span>
          </h2>
          <div className="space-y-3 text-sm text-neutral-600">
            <p>
              <strong>Pre-Processing Window Only:</strong> Cancellation requests are accepted strictly before optical lab lens allocation or warehouse packing begins. Once a prescription lens enters edging/surfacing or a frame shipment is packed/manifested with our courier partner, <strong>cancellation is strictly prohibited</strong> and no refund applies.
            </p>
            <p>
              <strong>Doorstep Refusal / Undeliverable RTO:</strong> If a customer refuses delivery at the doorstep, provides an incorrect address/contact number, or fails to accept delivery after courier attempts, Specslook reserves the right to deduct full forward + reverse logistics, packaging, and restocking charges before issuing any remaining balance strictly as Store Credit, and may permanently disable COD eligibility on the customer&apos;s account.
            </p>
          </div>
        </section>

        {/* Section 6: Limited Manufacturing Warranty */}
        <section className="space-y-4 text-neutral-700 leading-relaxed border-t border-neutral-100 pt-8">
          <h2 className="text-xl sm:text-2xl font-black text-neutral-950 uppercase tracking-tight flex items-center gap-2.5">
            <span className="text-red-600 text-sm font-mono">06.</span>
            <span>Limited Manufacturing Warranty (Up to 1 Year — Strictly Restricted)</span>
          </h2>
          <p className="text-sm">
            Specslook provides a limited warranty covering <strong>only verified manufacturing defects</strong> for <strong>up to 1 year depending on the specific SKU and category</strong> (exact eligibility and duration are determined solely by Specslook invoice records; promotional, clearance, and accessory items carry zero warranty unless explicitly stated).
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs space-y-2">
              <h3 className="font-bold text-xs uppercase tracking-wider text-neutral-900 flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 text-red-600" />
                <span>Covered Under Limited Warranty</span>
              </h3>
              <ul className="list-disc pl-4 space-y-1 text-xs text-neutral-600">
                <li>Spontaneous factory solder or hinge joint separation without impact stress.</li>
                <li>Spontaneous factory frame plating peel occurring under normal dry indoor storage.</li>
                <li>Verified optical lab manufacturing defects reported strictly within 7 days of delivery with original prescription slip.</li>
              </ul>
            </div>
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs space-y-2">
              <h3 className="font-bold text-xs uppercase tracking-wider text-red-700 flex items-center gap-1.5">
                <Ban className="w-4 h-4 text-red-600" />
                <span>Strictly NOT Covered (Void Warranty)</span>
              </h3>
              <ul className="list-disc pl-4 space-y-1 text-xs text-neutral-600">
                <li>Any physical damage: accidental drops, breakage, snapping, bending, sitting/stepping on frames, or post-delivery crushing.</li>
                <li>Scratched, chipped, cracked, or chemical/heat-damaged lenses (car dashboards, hairdryers, alcohol/ammonia wipes).</li>
                <li>Sweat, perfume, hairspray, or saltwater corrosion, yellowing of nose pads, loose screws, or natural wear &amp; tear.</li>
                <li>Frames repaired, heated, glued, or altered by any third-party optician or customer.</li>
              </ul>
            </div>
          </div>
          <p className="text-sm text-neutral-600">
            <strong>Warranty Shipping &amp; Sole Remedy:</strong> To initiate a warranty inspection, the customer must ship the frame safely at their <strong>own courier cost and transit risk</strong> along with the original tax invoice to our Gurugram QC facility. Upon Specslook QC verification, our sole and exclusive obligation is limited to <strong>repairing the frame or issuing a one-time equivalent replacement / pro-rated store credit</strong> at Specslook&apos;s sole option (identical color/discontinued SKU not guaranteed; zero cash refunds). Any warranty service is strictly <strong>one-time per order</strong> and does not extend or restart the original warranty period.
          </p>
        </section>

        {/* Section 7: Prescription Responsibility */}
        <section className="space-y-4 text-neutral-700 leading-relaxed border-t border-neutral-100 pt-8">
          <h2 className="text-xl sm:text-2xl font-black text-neutral-950 uppercase tracking-tight flex items-center gap-2.5">
            <span className="text-red-600 text-sm font-mono">07.</span>
            <span>Customer Prescription Accuracy &amp; Adaptation</span>
          </h2>
          <p className="text-sm text-neutral-600">
            Custom lenses are precision-edged exclusively to the prescription parameters (SPH, CYL, Axis, ADD, PD) uploaded or authorized by the customer. Specslook bears <strong>no responsibility or return liability</strong> for visual discomfort resulting from: (a) incorrect, swapped (OD/OS), or outdated (&gt;12 months) prescriptions submitted by the customer, (b) customer preference changes in frame style or lens tint after confirmation, or (c) normal physiological adaptation periods (7–14 days) for progressive, bifocal, or cylindrical upgrades.
          </p>
        </section>

        {/* Section 8: Refund Timelines, Chargebacks & Jurisdiction */}
        <section className="space-y-4 text-neutral-700 leading-relaxed border-t border-neutral-100 pt-8">
          <h2 className="text-xl sm:text-2xl font-black text-neutral-950 uppercase tracking-tight flex items-center gap-2.5">
            <span className="text-red-600 text-sm font-mono">08.</span>
            <span>Settlement Timelines, Chargebacks &amp; Exclusive Jurisdiction</span>
          </h2>
          <div className="space-y-3 text-sm text-neutral-600">
            <p className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>
                <strong>Settlement Timelines:</strong> Approved Specslook Store Credits are issued within 48 business hours of physical QC clearance. Exceptionally approved bank/UPI refunds are processed strictly to the original payment instrument within <strong>7 to 10 banking days</strong> after QC clearance, net of all applicable logistics, packaging, lens, and processing deductions.
              </span>
            </p>
            <p>
              <strong>Chargeback &amp; Payment Dispute Safeguard:</strong> Initiating an unwarranted payment chargeback or bank dispute while an order is in transit, in lens crafting, or without completing Specslook&apos;s physical QC process automatically voids all warranties, credits, and support privileges. Specslook reserves the right to present complete order logs, prescription confirmations, courier delivery proofs, and QC inspection records to payment processors and legal authorities to contest unauthorized chargebacks and recover costs.
            </p>
            <p>
              <strong>Governing Law &amp; Jurisdiction:</strong> This policy is governed exclusively by the laws of the Republic of India, and any dispute, claim, or legal proceeding shall fall under the <strong>exclusive jurisdiction of the competent courts in Gurugram, Haryana, India</strong>. Specslook reserves the right to amend this policy at any time without prior notice.
            </p>
          </div>
        </section>

        {/* Support & Claim Submission Block */}
        <section className="bg-neutral-950 text-white p-6 sm:p-8 rounded-xs border border-neutral-900 space-y-4">
          <div className="flex items-center gap-2 text-red-500 text-xs font-black uppercase tracking-wider">
            <AlertCircle className="w-4 h-4" />
            <span>RETURNS, EXCHANGE &amp; QC INSPECTION DESK</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg sm:text-xl font-bold uppercase text-white">
                Need Direct Concierge Assistance?
              </h3>
              <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed mt-1">
                Submit your request using the form above or share your Order ID, invoice copy, and uncut 360&deg; unboxing video with our QC &amp; Grievance Desk (Mon–Sat, 10:00 AM to 7:00 PM IST):
              </p>
            </div>
            <button
              type="button"
              onClick={() => document.getElementById('return-exchange-request')?.scrollIntoView({ behavior: 'smooth' })}
              className="shrink-0 bg-red-600 hover:bg-red-700 text-white text-xs font-black px-5 py-3 uppercase tracking-widest rounded-xs cursor-pointer"
            >
              Open Request Form
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs text-neutral-300">
            <div className="flex items-start gap-2">
              <Phone className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-white">Concierge &amp; WhatsApp</div>
                <a href="tel:8368853448" className="hover:text-red-400 transition-colors">8368853448 (+91 83688 53448)</a>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Mail className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-white">QC &amp; Claims Email</div>
                <a href="mailto:info@specslook.com" className="hover:text-red-400 transition-colors">info@specslook.com</a>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-white">QC Inspection Hub</div>
                <div>Specslook, Dreamz Mall, Sec 4-7 Circle, Gurugram, Haryana - 122001</div>
              </div>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
};
