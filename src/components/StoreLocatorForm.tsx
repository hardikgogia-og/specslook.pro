import React, { useState } from 'react';
import { MapPin, Phone, User, Building, CheckCircle2, ArrowRight, Navigation, MessageCircle, Copy } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

const WHATSAPP_NUMBER = '918368853448';

function openWhatsAppLink(url: string) {
  try {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {
    // Fallback link button remains visible in the confirmation card
  }
}

interface StoreLocatorFormProps {
  variant?: 'card' | 'embedded' | 'dark';
  className?: string;
}

export const StoreLocatorForm: React.FC<StoreLocatorFormProps> = ({ variant = 'card', className = '' }) => {
  const { stores, showToast } = useStore();
  const [customerName, setCustomerName] = useState('');
  const [cityName, setCityName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [matchedStores, setMatchedStores] = useState<typeof stores>([]);
  const [isOtherCity, setIsOtherCity] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customerName.trim();
    const cleanCity = cityName.trim();
    const cleanPhone = contactNumber.trim();
    if (!cleanName || !cleanCity || !cleanPhone) {
      showToast('Please fill out all fields to locate a store.');
      return;
    }

    const normalizedCity = cleanCity.toLowerCase();
    const isGurgaonAlias =
      normalizedCity.includes('guru') ||
      normalizedCity.includes('gurgaon') ||
      normalizedCity.includes('ggn');
    const isDelhiAlias = normalizedCity === 'delhi' || normalizedCity.includes('new delhi');

    const matches = stores.filter((s) => {
      const storeCity = (s.city || '').toLowerCase();
      const storeCountry = (s.country || '').toLowerCase();
      const storeAddr = (s.address || '').toLowerCase();
      if (isGurgaonAlias && storeCity === 'gurugram') return true;
      if (isDelhiAlias && (storeCity === 'new delhi' || storeCity.includes('delhi'))) return true;
      return (
        storeCity.includes(normalizedCity) ||
        storeCountry.includes(normalizedCity) ||
        storeAddr.includes(normalizedCity)
      );
    });

    if (matches.length > 0) {
      setMatchedStores(matches);
      setIsOtherCity(false);
    } else {
      setMatchedStores([]);
      setIsOtherCity(true);
    }

    const message = [
      `*New Specslook Store Enquiry*`,
      `------------------------------------------`,
      `Name: ${cleanName}`,
      `City: ${cleanCity}`,
      `Phone: +91 ${cleanPhone}`,
      `Matched Boutiques: ${matches.length > 0 ? matches.map((s) => s.name).join(', ') : 'Requested nearest boutique / concierge'}`,
      `------------------------------------------`,
      `_Sent via Specslook Store Locator (${typeof window !== 'undefined' ? window.location.origin : 'https://www.specslook.com'}/store/)_`
    ].join('\n');

    const waLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    setWhatsappUrl(waLink);
    setSubmitted(true);
    showToast(`Store enquiry ready for ${cleanCity}! Opening WhatsApp...`);
    openWhatsAppLink(waLink);
  };

  const handleCopyLink = () => {
    if (!whatsappUrl) return;
    navigator.clipboard?.writeText(whatsappUrl);
    showToast('WhatsApp enquiry link copied!');
  };

  const handleReset = () => {
    setSubmitted(false);
    setCustomerName('');
    setCityName('');
    setContactNumber('');
    setMatchedStores([]);
    setIsOtherCity(false);
    setWhatsappUrl('');
  };

  const isDark = variant === 'dark';

  return (
    <div
      id="locate-store-section"
      className={`rounded-xs transition-all ${
        isDark
          ? 'bg-neutral-900 text-white border border-neutral-800 p-6 sm:p-10 shadow-2xl'
          : 'bg-white text-neutral-900 border border-neutral-200 p-6 sm:p-10 shadow-sm'
      } ${className}`}
    >
      <div className="max-w-3xl mx-auto">
        {/* Form Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-600/10 border border-red-500/20 text-red-600 text-[10px] font-black uppercase tracking-widest rounded-xs mb-3">
            <MapPin className="w-3.5 h-3.5" />
            <span>GLOBAL OPTICAL CONCIERGE</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
            LOCATE A STORE IN YOUR CITY
          </h2>
          <p className={`text-xs sm:text-sm mt-2 max-w-lg mx-auto ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
            Enter your details below to instantly find the nearest Specslook Flagship Boutique and send your enquiry directly on WhatsApp.
          </p>
        </div>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="space-y-4" id="locate-store-form">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Customer Name */}
              <div>
                <label
                  htmlFor="customer-name"
                  className={`block text-[11px] font-extrabold uppercase tracking-wider mb-1.5 ${
                    isDark ? 'text-neutral-300' : 'text-neutral-700'
                  }`}
                >
                  Customer Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    id="customer-name"
                    name="customer-name"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your full name"
                    className={`w-full pl-9 pr-3 py-3 text-xs font-medium rounded-xs border transition-all focus:outline-none focus:ring-1 ${
                      isDark
                        ? 'bg-neutral-950 border-neutral-800 text-white placeholder-neutral-500 focus:border-red-500 focus:ring-red-500'
                        : 'bg-neutral-50 border-neutral-300 text-neutral-900 placeholder-neutral-400 focus:border-neutral-900 focus:ring-neutral-900'
                    }`}
                  />
                </div>
              </div>

              {/* City Name */}
              <div>
                <label
                  htmlFor="city-name"
                  className={`block text-[11px] font-extrabold uppercase tracking-wider mb-1.5 ${
                    isDark ? 'text-neutral-300' : 'text-neutral-700'
                  }`}
                >
                  City Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400">
                    <Building className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    id="city-name"
                    name="city-name"
                    required
                    value={cityName}
                    onChange={(e) => setCityName(e.target.value)}
                    placeholder="e.g. Gurugram, Delhi, Mumbai"
                    className={`w-full pl-9 pr-3 py-3 text-xs font-medium rounded-xs border transition-all focus:outline-none focus:ring-1 ${
                      isDark
                        ? 'bg-neutral-950 border-neutral-800 text-white placeholder-neutral-500 focus:border-red-500 focus:ring-red-500'
                        : 'bg-neutral-50 border-neutral-300 text-neutral-900 placeholder-neutral-400 focus:border-neutral-900 focus:ring-neutral-900'
                    }`}
                  />
                </div>
              </div>

              {/* Contact Number */}
              <div>
                <label
                  htmlFor="contact-number"
                  className={`block text-[11px] font-extrabold uppercase tracking-wider mb-1.5 ${
                    isDark ? 'text-neutral-300' : 'text-neutral-700'
                  }`}
                >
                  Contact Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400">
                    <Phone className="w-4 h-4" />
                  </div>
                  <input
                    type="tel"
                    id="contact-number"
                    name="contact-number"
                    required
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="e.g. 98110XXXXX"
                    pattern="[0-9]{10}"
                    title="Please enter a valid 10-digit mobile number"
                    className={`w-full pl-9 pr-3 py-3 text-xs font-medium rounded-xs border transition-all focus:outline-none focus:ring-1 ${
                      isDark
                        ? 'bg-neutral-950 border-neutral-800 text-white placeholder-neutral-500 focus:border-red-500 focus:ring-red-500'
                        : 'bg-neutral-50 border-neutral-300 text-neutral-900 placeholder-neutral-400 focus:border-neutral-900 focus:ring-neutral-900'
                    }`}
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 text-center">
              <button
                type="submit"
                id="submit-locate-store"
                className="w-full sm:w-auto px-10 py-3.5 bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase tracking-widest rounded-xs shadow-md transition-all cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <span>Find Stores & Send Enquiry</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="bg-emerald-500/10 border border-emerald-500/30 p-5 rounded-xs space-y-4">
              <div className="flex items-start gap-4">
                <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-extrabold text-emerald-500 uppercase">
                    Thank You, {customerName}!
                  </h4>
                  <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-300' : 'text-neutral-700'}`}>
                    Your store enquiry for <strong>{cityName}</strong> (+91 {contactNumber}) is ready and linked to our WhatsApp concierge. Tap the button below if WhatsApp did not open automatically.
                  </p>
                </div>
              </div>

              {whatsappUrl && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider rounded-xs transition-colors shadow-md"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Send Enquiry on WhatsApp (wa.me/918368853448)</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-3 text-xs font-bold uppercase tracking-wider rounded-xs border transition-colors cursor-pointer ${
                      isDark
                        ? 'border-neutral-700 text-neutral-200 hover:bg-neutral-800'
                        : 'border-neutral-300 text-neutral-800 hover:bg-neutral-100'
                    }`}
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </button>
                </div>
              )}
            </div>

            {/* Results based on city */}
            {!isOtherCity && matchedStores.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                  <h3 className="text-sm font-black uppercase tracking-wider text-red-500">
                    {matchedStores.length} Official Store{matchedStores.length > 1 ? 's' : ''} Found in {cityName}
                  </h3>
                  <span className="text-[11px] text-neutral-400">Open Daily</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {matchedStores.map((store) => (
                    <div
                      key={store.id}
                      className="p-4 bg-neutral-950/70 border border-neutral-800 rounded-xs hover:border-red-500/50 transition-colors space-y-2 text-left"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-white">{store.name}</span>
                        <span className="text-[9px] bg-red-600/20 text-red-400 px-1.5 py-0.5 rounded-xs font-bold uppercase">
                          {store.type || 'Boutique'}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-300 flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                        <span>{store.address}</span>
                      </p>
                      <div className="pt-2 flex items-center justify-between text-[11px] border-t border-neutral-800/80">
                        <a
                          href={`tel:${store.phone}`}
                          className="text-red-400 hover:text-red-300 font-bold flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3" />
                          <span>{store.phone}</span>
                        </a>
                        <span className="text-[10px] text-neutral-500">{store.timings}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-6 bg-neutral-950/70 border border-neutral-800 rounded-xs space-y-3 text-left">
                <div className="flex items-center gap-2 text-red-500 font-bold text-xs uppercase tracking-wider">
                  <Navigation className="w-4 h-4" />
                  <span>Doorstep Optical Concierge For {cityName}</span>
                </div>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  Our team will connect you with our nearest boutique or partner clinic in <strong>{cityName}</strong> via WhatsApp, or arrange express insured shipping and doorstep styling assistance.
                </p>
                <div className="p-3 bg-neutral-900 border border-neutral-800 text-xs text-neutral-400 space-y-1">
                  <div className="font-semibold text-white">Direct Concierge Assistance:</div>
                  <div>Phone: <a href="tel:+918368853448" className="text-red-400 underline">+91 83688 53448</a> (10:00 AM - 8:00 PM)</div>
                  <div>WhatsApp: <a href={whatsappUrl || 'https://wa.me/918368853448'} target="_blank" rel="noopener noreferrer" className="text-emerald-400 font-medium hover:underline">wa.me/918368853448</a> (Chat with an Optometrist)</div>
                </div>
              </div>
            )}

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={handleReset}
                className="text-xs text-neutral-400 hover:text-white underline font-semibold uppercase tracking-wider cursor-pointer"
              >
                Search Another City
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
