import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { Property } from '../types';
import { PropertyGallery } from '../components/PropertyGallery';
import { PropertyCard } from '../components/PropertyCard';

interface PropertyDetailsPageProps {
  propertyId: number;
}

export function PropertyDetailsPage({ propertyId }: PropertyDetailsPageProps) {
  const { user, branding, general, savedIds, toggleSaved, navigate, t } = useApp();
  const [property, setProperty] = useState<Property | null>(null);
  const [similar, setSimilar] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Inquiry form state
  const [senderName, setSenderName] = useState(user?.fullName || '');
  const [senderPhone, setSenderPhone] = useState(user?.phone || '');
  const [senderEmail, setSenderEmail] = useState(user?.email || '');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [inquiryError, setInquiryError] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setSubmitted(false);
    apiRequest<{ property: Property; similar: Property[] }>(`/api/public/properties/${propertyId}`)
      .then((res) => {
        if (!active) return;
        setProperty(res.property);
        setSimilar(res.similar || []);
        setMessage(
          `Hello, I am interested in ${res.property.title} (${res.property.propertyCode}) in ${res.property.district}, ${res.property.city}. Please share viewing availability.`
        );
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Property not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [propertyId]);

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!property) return;
    setInquiryError('');
    setSubmitting(true);
    try {
      await apiRequest('/api/public/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          propertyId: property.id,
          senderName,
          senderPhone,
          senderEmail,
          message,
        }),
      });
      setSubmitted(true);
    } catch (err) {
      setInquiryError(err instanceof Error ? err.message : 'Could not send inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14">
        <div className="h-96 bg-slate-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#102A43]">Property Unavailable</h1>
        <p className="text-sm text-slate-600">{error || 'This listing could not be found.'}</p>
        <button
          type="button"
          onClick={() => navigate('/properties')}
          className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer"
          style={{ backgroundColor: branding.primaryColor || '#102A43' }}
        >
          Back to Properties
        </button>
      </div>
    );
  }

  const isSaved = savedIds.has(property.id);
  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(property.price);

  const contactPhone = property.agentPhone || property.ownerPhone || general.contactPhone;
  const whatsappRaw = (property.agentWhatsapp || general.whatsappNumber || contactPhone).replace(
    /[^\d]/g,
    ''
  );
  const whatsappHref = `https://wa.me/${whatsappRaw}?text=${encodeURIComponent(
    `Hello, I am inquiring about ${property.title} (${property.propertyCode}) on ${branding.systemName}.`
  )}`;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-14">
      <div>
        <button
          type="button"
          onClick={() => navigate(`/properties?city=${encodeURIComponent(property.city)}`)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#102A43] mb-6 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to {property.city} Properties</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Gallery + Overview */}
          <div className="lg:col-span-8 space-y-8">
            <PropertyGallery images={property.images} title={property.title} />

            <div className="space-y-4 pb-6 border-b border-slate-200">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="font-semibold text-[#102A43]">
                  {property.listingType === 'Sale' ? t('for_sale') : t('for_rent')}
                </span>
                <span aria-hidden="true">·</span>
                <span>{property.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{property.propertyCode}</span>
                <span aria-hidden="true">·</span>
                <span>Status: {property.status}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Listed {property.listingDate}</span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#102A43]">
                    {property.title}
                  </h1>
                  <p className="flex items-center gap-1.5 text-sm text-slate-600">
                    <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>
                      {property.address} ({property.district}, {property.city})
                    </span>
                  </p>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <div className="font-display text-3xl font-bold text-[#102A43] tabular-nums">
                    {formattedPrice}
                    {property.listingType === 'Rent' && (
                      <span className="text-sm font-normal text-slate-500 ml-1">/ month</span>
                    )}
                  </div>
                  <div className="mt-2 flex sm:justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleSaved(property.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-rose-600 text-rose-600' : ''}`} />
                      <span>{isSaved ? t('saved_property') : t('save_property')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(window.location.href);
                        setCopiedNotice(true);
                        setTimeout(() => setCopiedNotice(false), 2000);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{copiedNotice ? 'Link Copied' : 'Share'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Key Specifications */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-xs text-slate-500">Property Size</div>
                <div className="font-display font-bold text-lg text-[#102A43] mt-1 tabular-nums">
                  {property.areaSqm.toLocaleString()} m²
                </div>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-xs text-slate-500">Bedrooms</div>
                <div className="font-display font-bold text-lg text-[#102A43] mt-1 tabular-nums">
                  {property.bedrooms > 0 ? property.bedrooms : 'N/A'}
                </div>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-xs text-slate-500">Bathrooms</div>
                <div className="font-display font-bold text-lg text-[#102A43] mt-1 tabular-nums">
                  {property.bathrooms > 0 ? property.bathrooms : 'N/A'}
                </div>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-xs text-slate-500">City & District</div>
                <div className="font-display font-bold text-sm text-[#102A43] mt-1">
                  {property.city}, {property.district}
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-3">
              <h2 className="font-display text-xl font-bold text-[#102A43]">Property Overview</h2>
              <p className="text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {property.description}
              </p>
            </div>

            {/* Facilities */}
            {property.facilities.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-display text-xl font-bold text-[#102A43]">
                  Facilities & Utilities
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {property.facilities.map((fac) => (
                    <li
                      key={fac}
                      className="flex items-center gap-2 text-sm text-slate-700 py-2 px-3 bg-slate-50 border border-slate-200 rounded-lg"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                      <span>{fac}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Column: Agent Card + Inquiry Form */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-center gap-3.5">
                {property.agentPhoto && (
                  <img
                    src={property.agentPhoto}
                    alt={property.agentName || 'Property Advisor'}
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 rounded-lg object-cover bg-slate-100 shrink-0"
                  />
                )}
                <div>
                  <div className="text-xs text-slate-500">Assigned Advisor / Owner</div>
                  <h3 className="font-display font-bold text-base text-[#102A43]">
                    {property.agentName || property.ownerName || branding.systemName}
                  </h3>
                  <p className="text-xs font-mono text-slate-600 tabular-nums">{contactPhone}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`tel:${contactPhone}`}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-white rounded-lg"
                  style={{ backgroundColor: branding.primaryColor || '#102A43' }}
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>{t('call_agent')}</span>
                </a>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <h4 className="font-display font-semibold text-sm text-[#102A43] mb-3">
                  Request Viewing or Information
                </h4>
                {submitted ? (
                  <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 space-y-1">
                    <div className="font-semibold">Inquiry Sent Successfully</div>
                    <p className="text-xs">
                      Our {property.city} representative will contact you shortly regarding{' '}
                      {property.propertyCode}.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleInquiry} className="space-y-3">
                    {inquiryError && (
                      <p className="text-xs text-rose-600">{inquiryError}</p>
                    )}
                    <input
                      type="text"
                      required
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      type="tel"
                      required
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                      placeholder="Phone / WhatsApp (+252 ...)"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      type="email"
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="Email address (optional)"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <textarea
                      rows={3}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-[#102A43] rounded-lg cursor-pointer disabled:opacity-50"
                      style={{ backgroundColor: branding.secondaryColor || '#D4AF37' }}
                    >
                      {submitting ? 'Sending...' : t('send_inquiry')}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Similar Properties in Same City */}
      {similar.length > 0 && (
        <section className="pt-10 border-t border-slate-200 space-y-6">
          <h2 className="font-display text-2xl font-bold text-[#102A43]">
            {t('similar_properties')} {property.city}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {similar.map((item) => (
              <PropertyCard key={item.id} property={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
