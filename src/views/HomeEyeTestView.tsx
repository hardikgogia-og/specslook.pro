import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  CheckCircle,
  ShieldCheck,
  Award,
  Sparkles,
  Phone,
  User,
  Mail,
  Eye,
  Check,
  Glasses,
  Loader2,
  AlertCircle,
  Lock
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { createEyeTestBooking } from '../lib/firestoreStore.ts';

function submitPayUHostedForm(actionUrl: string, params: Record<string, string>) {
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
}

export const HomeEyeTestView: React.FC = () => {
  const { showToast } = useStore();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    city: 'Delhi NCR',
    pincode: '',
    preferredDate: '',
    preferredTime: '11:00 AM - 01:00 PM',
    membersCount: '1 Person',
    notes: ''
  });

  const [submitted, setSubmitted] = useState(false);
  const [confirmedTxnId, setConfirmedTxnId] = useState('');
  const [paymentFailureMsg, setPaymentFailureMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const status = params.get('status');
    const txnid = params.get('txnid') || '';
    const reason = params.get('reason') || '';

    if (status === 'success') {
      setSubmitted(true);
      setConfirmedTxnId(txnid);
      setPaymentFailureMsg('');
      showToast('₹49 payment verified! Your Home Eye Test is confirmed.', 'success');
    } else if (status === 'failure') {
      setSubmitted(false);
      setPaymentFailureMsg(reason || 'Payment was cancelled or declined. No booking was charged — please try again.');
      showToast('Payment could not be completed. Please retry.', 'error');
    }
  }, [showToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError('');
    setPaymentFailureMsg('');

    const cleanPhone = formData.phone.replace(/\D/g, '').slice(-10);
    const emailTrimmed = formData.email.trim();
    if (!formData.name.trim() || cleanPhone.length < 10 || !emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed) || !formData.address.trim() || !formData.preferredDate) {
      const msg = 'Please enter your name, a valid 10-digit phone number, valid email address, full address, and preferred date.';
      setBookingError(msg);
      showToast(msg, 'error');
      return;
    }

    setSubmitting(true);
    try {
      // Best-effort save booking request in Firestore before redirecting to PayU
      await createEyeTestBooking({
        name: formData.name.trim(),
        phone: cleanPhone,
        email: emailTrimmed,
        address: formData.address.trim(),
        city: formData.city,
        preferredDate: formData.preferredDate,
        preferredSlot: formData.preferredTime
      }).catch((err) => console.warn('Eye test Firestore pre-save note:', err));

      // Initiate locked ₹49.00 PayU checkout session (server enforces amount = 49.00)
      const res = await fetch('/api/payu/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingType: 'eyetest',
          type: 'eyetest',
          productinfo: 'Specslook Home Eye Test Booking',
          customer: {
            fullName: formData.name.trim(),
            name: formData.name.trim(),
            phone: cleanPhone,
            email: emailTrimmed,
            address: formData.address.trim(),
            addressLine1: formData.address.trim(),
            city: formData.city,
            pinCode: formData.pincode.trim()
          },
          preferredDate: formData.preferredDate,
          preferredSlot: formData.preferredTime,
          membersCount: formData.membersCount
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.actionUrl || !data?.params) {
        throw new Error(data?.error || 'Could not initiate ₹49 PayU payment. Please try again.');
      }

      submitPayUHostedForm(data.actionUrl, data.params);
    } catch (err: any) {
      const msg = err?.message || 'Unable to initiate payment right now. Please try again.';
      setBookingError(msg);
      showToast(msg, 'error');
      setSubmitting(false);
    }
  };

  const steps = [
    {
      num: '01',
      title: 'Schedule Your Slot',
      desc: 'Pick your preferred date and 2-hour window. Our team calls to confirm your address and vision profile.'
    },
    {
      num: '02',
      title: '14-Point Clinical Exam',
      desc: 'A certified master optometrist visits with computerized autorefractors and hospital-grade trial lenses.'
    },
    {
      num: '03',
      title: '100+ Frames at Home',
      desc: 'Try on our curated luxury collection of titanium, acetate, and aviator frames in your natural room lighting.'
    },
    {
      num: '04',
      title: 'Doorstep Delivery',
      desc: 'Your custom lenses are crafted in our ISO optical laboratory and hand-delivered within 48 to 72 hours.'
    }
  ];

  return (
    <div className="bg-white min-h-screen pb-24">
      {/* Hero Section */}
      <section className="bg-neutral-950 text-white py-16 px-4 sm:px-6 lg:px-8 border-b border-neutral-900">
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center gap-2 bg-red-600/20 text-red-500 border border-red-500/30 px-3 py-1 rounded-xs text-xs font-black tracking-widest uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>CLINICAL OPTOMETRY AT YOUR DOORSTEP</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white">
            Specslook Home Eye Test
          </h1>
          <p className="text-sm sm:text-base text-neutral-300 max-w-2xl mx-auto leading-relaxed">
            Experience comprehensive 14-point computerized eye examinations by certified optometrists in the comfort of your living room. Try on 100+ premium frames with zero purchase obligation.
          </p>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Booking Form (7 Cols) */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-10 border border-neutral-200 rounded-xs shadow-xs">
            <div className="border-b border-neutral-200 pb-4 mb-6">
              <span className="text-xs font-extrabold text-red-600 uppercase tracking-widest block">
                RESERVE YOUR APPOINTMENT
              </span>
              <h2 className="text-2xl font-black text-neutral-900 uppercase tracking-tight mt-1">
                Book Certified Optometrist Visit
              </h2>
              <p className="text-xs text-neutral-500 mt-1">
                Available across Delhi, Gurugram, Noida, Ghaziabad & Faridabad. 100% sanitized optical kit.
              </p>
            </div>

            {submitted ? (
              <div className="bg-neutral-900 text-white p-8 rounded-xs text-center space-y-4">
                <div className="w-12 h-12 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6 stroke-[3]" />
                </div>
                <span className="inline-block text-[10px] font-black uppercase tracking-widest bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-3 py-1 rounded-full">
                  ₹49 Payment Verified via PayU
                </span>
                <h3 className="text-xl font-black uppercase tracking-tight">Home Eye Test Booking Confirmed!</h3>
                <p className="text-xs text-neutral-300 max-w-md mx-auto">
                  Thank you{formData.name ? <>, <strong className="text-white">{formData.name}</strong></> : ''}. Your ₹49 booking payment has been verified. Our chief optometrist coordinator will call you within 30 minutes to confirm your appointment.
                </p>
                {confirmedTxnId && (
                  <div className="inline-block bg-neutral-800 border border-neutral-700 px-4 py-2 rounded-xs text-[11px] font-mono text-neutral-200">
                    Transaction Ref: <strong className="text-white">{confirmedTxnId}</strong>
                  </div>
                )}
                <div className="pt-4 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <a
                    href={`https://wa.me/918368853448?text=${encodeURIComponent(`Hi Specslook, I just paid ₹49 and booked a Home Eye Test (Ref: ${confirmedTxnId || 'confirmed'}).`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-xs text-xs font-bold uppercase tracking-wider hover:bg-emerald-700 transition-colors"
                  >
                    <span>Instant WhatsApp Confirmation</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setConfirmedTxnId('');
                      if (typeof window !== 'undefined') {
                        window.history.replaceState({}, '', '/home/home-eyetest/');
                      }
                    }}
                    className="text-xs font-bold text-neutral-400 hover:text-white uppercase tracking-wider underline cursor-pointer"
                  >
                    Book Another Slot
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {paymentFailureMsg && (
                  <div className="p-3.5 bg-red-50 border border-red-300 text-red-800 text-xs rounded-xs flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                    <div>
                      <strong className="block font-bold">Payment Not Completed</strong>
                      <span>{paymentFailureMsg}</span>
                    </div>
                  </div>
                )}
                {bookingError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{bookingError}</span>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5">
                      Full Name *
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Rahul Sharma"
                        className="w-full bg-neutral-50 border border-neutral-300 px-3.5 py-2.5 text-xs text-neutral-900 rounded-xs focus:bg-white focus:border-neutral-900 focus:outline-hidden"
                      />
                      <User className="w-4 h-4 text-neutral-400 absolute right-3 top-3 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5">
                      Phone Number *
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={e => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="e.g. 9876543210"
                        className="w-full bg-neutral-50 border border-neutral-300 px-3.5 py-2.5 text-xs text-neutral-900 rounded-xs focus:bg-white focus:border-neutral-900 focus:outline-hidden"
                      />
                      <Phone className="w-4 h-4 text-neutral-400 absolute right-3 top-3 pointer-events-none" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5">
                      Email Address *
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                        placeholder="e.g. rahul@example.com"
                        className="w-full bg-neutral-50 border border-neutral-300 px-3.5 py-2.5 text-xs text-neutral-900 rounded-xs focus:bg-white focus:border-neutral-900 focus:outline-hidden"
                      />
                      <Mail className="w-4 h-4 text-neutral-400 absolute right-3 top-3 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5">
                      City / Region
                    </label>
                    <select
                      value={formData.city}
                      onChange={e => setFormData({ ...formData, city: e.target.value })}
                      className="w-full bg-neutral-50 border border-neutral-300 px-3.5 py-2.5 text-xs text-neutral-900 rounded-xs focus:bg-white focus:border-neutral-900 focus:outline-hidden"
                    >
                      <option value="Delhi">Delhi Central & South</option>
                      <option value="Gurugram">Gurugram / DLF Cyber City</option>
                      <option value="Noida">Noida & Greater Noida</option>
                      <option value="Faridabad">Faridabad</option>
                      <option value="Ghaziabad">Ghaziabad / Indirapuram</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5">
                    Complete Address (Flat / House / Tower / Landmark) *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={formData.address}
                    onChange={e => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Enter full address for the visiting optometrist"
                    className="w-full bg-neutral-50 border border-neutral-300 p-3 text-xs text-neutral-900 rounded-xs focus:bg-white focus:border-neutral-900 focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5">
                      Preferred Date *
                    </label>
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().split('T')[0]}
                      value={formData.preferredDate}
                      onChange={e => setFormData({ ...formData, preferredDate: e.target.value })}
                      className="w-full bg-neutral-50 border border-neutral-300 px-3 py-2.5 text-xs text-neutral-900 rounded-xs focus:bg-white focus:border-neutral-900 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5">
                      Time Window *
                    </label>
                    <select
                      value={formData.preferredTime}
                      onChange={e => setFormData({ ...formData, preferredTime: e.target.value })}
                      className="w-full bg-neutral-50 border border-neutral-300 px-3 py-2.5 text-xs text-neutral-900 rounded-xs focus:bg-white focus:border-neutral-900 focus:outline-hidden"
                    >
                      <option value="09:00 AM - 11:00 AM">09:00 AM - 11:00 AM</option>
                      <option value="11:00 AM - 01:00 PM">11:00 AM - 01:00 PM</option>
                      <option value="02:00 PM - 04:00 PM">02:00 PM - 04:00 PM</option>
                      <option value="04:00 PM - 06:00 PM">04:00 PM - 06:00 PM</option>
                      <option value="06:00 PM - 08:00 PM">06:00 PM - 08:00 PM</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1.5">
                      Persons Testing
                    </label>
                    <select
                      value={formData.membersCount}
                      onChange={e => setFormData({ ...formData, membersCount: e.target.value })}
                      className="w-full bg-neutral-50 border border-neutral-300 px-3 py-2.5 text-xs text-neutral-900 rounded-xs focus:bg-white focus:border-neutral-900 focus:outline-hidden"
                    >
                      <option value="1 Person">1 Person</option>
                      <option value="2 People (Couples)">2 People</option>
                      <option value="3+ Family Members">3+ Family Members</option>
                    </select>
                  </div>
                </div>

                <div className="pt-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-neutral-950 text-white hover:bg-red-600 disabled:bg-neutral-400 rounded-xs border border-neutral-800 p-4 sm:p-5 transition-colors shadow-md cursor-pointer text-left group"
                  >
                    {submitting ? (
                      <div className="flex items-center justify-center gap-2 py-3 text-xs font-extrabold uppercase tracking-widest">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Redirecting to PayU...</span>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/15">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 text-xs text-neutral-300">
                              <span>Regular Fee</span>
                              <span className="line-through font-semibold tabular-nums">₹499</span>
                            </div>
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="text-xl sm:text-2xl font-black text-white tracking-tight tabular-nums">
                                Pay only ₹49
                              </span>
                              <span className="inline-flex items-center bg-red-600 group-hover:bg-neutral-950 text-white text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full transition-colors">
                                90% OFF 😳
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-neutral-200 shrink-0">
                            <Lock className="w-3.5 h-3.5 text-emerald-400 group-hover:text-white transition-colors" />
                            <span>Secured by PayU</span>
                          </div>
                        </div>

                        <div className="text-center font-extrabold text-xs sm:text-sm uppercase tracking-widest">
                          Book Your Home Eye Test
                        </div>
                      </div>
                    )}
                  </button>
                  <p className="text-[11px] text-neutral-500 text-center mt-2">
                    Online prepaid only via PayU (UPI / Card / NetBanking). 14-point computerized eye exam &amp; 100+ frames trial at home.
                  </p>
                </div>
              </form>
            )}
          </div>

          {/* Right Column: Benefits & Features (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-neutral-50 p-6 sm:p-8 border border-neutral-200 rounded-xs space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-600 text-white rounded-full flex items-center justify-center shrink-0">
                  <Glasses className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-neutral-900 uppercase">100+ Frames to Try</h3>
                  <p className="text-xs text-neutral-500">Curated showcase brought right to your living room</p>
                </div>
              </div>

              <ul className="space-y-3 pt-2 text-xs text-neutral-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>14-point clinical refraction</strong> using hospital-grade portable autorefractor machines.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Certified optometrists</strong> trained in clinical refraction, astigmatism, and presbyopia.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Digital pupillometer pupil-distance (PD)</strong> measurement for zero optical distortion.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Instant digital prescription</strong> sent to your WhatsApp and email within 10 minutes.</span>
                </li>
              </ul>
            </div>

            {/* Direct WhatsApp Callout */}
            <div className="bg-neutral-900 text-white p-6 border border-neutral-800 rounded-xs flex items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-black text-red-500 uppercase tracking-widest block">NEED INSTANT HELP?</span>
                <h4 className="font-bold text-sm mt-0.5">Book via WhatsApp Concierge</h4>
                <p className="text-xs text-neutral-400 mt-0.5">+91 83688 53448</p>
              </div>
              <a
                href="https://wa.me/918368853448?text=Hi%20Specslook,%20I%20would%20like%20to%20book%20a%20Home%20Eye%20Test."
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xs uppercase tracking-wider shrink-0 transition-colors"
              >
                Chat Now
              </a>
            </div>
          </div>
        </div>

        {/* 4 Steps Section */}
        <div className="mt-20 pt-12 border-t border-neutral-200">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-black text-red-600 uppercase tracking-widest">HOW IT WORKS</span>
            <h2 className="text-2xl sm:text-3xl font-black text-neutral-900 uppercase tracking-tight mt-1">
              Seamless 4-Step Optical Care
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map(step => (
              <div key={step.num} className="bg-neutral-50 p-6 rounded-xs border border-neutral-200 relative">
                <span className="text-3xl font-black text-neutral-200 block mb-2">{step.num}</span>
                <h3 className="font-bold text-sm text-neutral-900 uppercase mb-1.5">{step.title}</h3>
                <p className="text-xs text-neutral-600 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
