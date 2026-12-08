import { useState } from 'react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

export function ContactPage() {
  const { general, branding } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/api/public/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          senderName: name,
          senderPhone: phone,
          senderEmail: email,
          message,
        }),
      });
      setSubmitted(true);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold text-[#102A43]">
              Contact {branding.systemName}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Reach our property advisors for private viewings, corporate leasing, property
              valuation, or investment advisory anywhere in Somalia.
            </p>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-200 text-sm text-slate-700">
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-[#102A43] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-[#102A43]">Headquarters</div>
                <p className="text-slate-600">{general.officeAddress}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-5 w-5 text-[#102A43] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-[#102A43]">Telephone</div>
                <a href={`tel:${general.contactPhone}`} className="text-slate-600 tabular-nums">
                  {general.contactPhone}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MessageCircle className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-[#102A43]">WhatsApp Desk</div>
                <a
                  href={`https://wa.me/${general.whatsappNumber.replace(/[^\d]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 font-medium tabular-nums"
                >
                  {general.whatsappNumber}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-[#102A43] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-[#102A43]">Email</div>
                <a href={`mailto:${general.email}`} className="text-slate-600">
                  {general.email}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white border border-slate-200 rounded-xl p-8">
            <h2 className="font-display text-xl font-bold text-[#102A43] mb-5">
              Send Us a Message
            </h2>

            {submitted ? (
              <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
                <div className="font-semibold">Thank you for contacting {branding.systemName}.</div>
                <p className="text-sm">
                  Your inquiry has been logged in our system and an advisor will follow up shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-2 px-4 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-lg cursor-pointer"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
                    {error}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Phone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Message
                  </label>
                  <textarea
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us the city, property type, or question you have..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 text-sm font-semibold text-white rounded-lg cursor-pointer disabled:opacity-50"
                  style={{ backgroundColor: branding.primaryColor || '#102A43' }}
                >
                  {submitting ? 'Sending...' : 'Submit Inquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
