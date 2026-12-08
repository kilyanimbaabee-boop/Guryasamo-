import { useState } from 'react';
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function AgentsPage() {
  const { agents, locations, branding, navigate } = useApp();
  const [cityFilter, setCityFilter] = useState('');

  const filtered = cityFilter ? agents.filter((a) => a.city === cityFilter) : agents;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold text-[#102A43]">
            Verified Real Estate Agents
          </h1>
          <p className="text-sm text-slate-600">
            Connect directly with regional {branding.systemName} property advisors across Somalia.
          </p>
        </div>

        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
        >
          <option value="">All Somali Cities</option>
          {locations.map((l) => (
            <option key={l.id} value={l.city}>
              {l.city}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((ag) => (
          <div key={ag.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-start gap-4">
              <img
                src={ag.photoUrl}
                alt={ag.name}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-xl object-cover bg-slate-100 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-display font-bold text-base text-[#102A43] truncate">
                    {ag.name}
                  </h2>
                  {ag.verified && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                </div>
                <p className="text-xs text-slate-600">{ag.title}</p>
                <p className="flex items-center gap-1 text-xs font-medium text-slate-500 mt-1">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{ag.city}</span>
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">{ag.bio}</p>

            <div className="text-xs text-slate-500 pt-2 border-t border-slate-100 space-y-1.5">
              <div>Languages: {ag.languages}</div>
              <div className="flex items-center gap-2 font-mono text-slate-700 tabular-nums">
                <Phone className="h-3.5 w-3.5" />
                <span>{ag.phone}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Mail className="h-3.5 w-3.5" />
                <span>{ag.email}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <a
                href={`https://wa.me/${ag.whatsapp.replace(/[^\d]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => navigate(`/properties?city=${encodeURIComponent(ag.city)}`)}
                className="py-2 px-3 text-xs font-semibold text-white rounded-lg cursor-pointer"
                style={{ backgroundColor: branding.primaryColor || '#102A43' }}
              >
                {ag.city} Listings
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
