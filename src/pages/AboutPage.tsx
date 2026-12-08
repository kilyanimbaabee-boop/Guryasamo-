import { Building2, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function AboutPage() {
  const { branding, locations, navigate } = useApp();

  const totalListings = locations.reduce((acc, l) => acc + (l.availableCount || 0), 0);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 space-y-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#102A43] leading-tight">
            Trusted Real Estate Infrastructure Across Somalia
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            {branding.systemName} connects Somali homeowners, institutional investors, diaspora
            buyers, and corporate tenants with verified properties across eight major regional
            markets. Every listing is categorized by district, title verification status, and
            transparent USD pricing.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200">
            <div>
              <div className="font-display text-2xl font-bold text-[#102A43] tabular-nums">
                {totalListings || 400}+
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Available Listings</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-[#102A43] tabular-nums">
                {locations.length || 8}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Somali Cities</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-[#102A43] tabular-nums">8</div>
              <div className="text-xs text-slate-500 mt-0.5">Property Categories</div>
            </div>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate('/properties')}
              className="px-6 py-3 text-sm font-semibold text-white rounded-lg cursor-pointer"
              style={{ backgroundColor: branding.primaryColor || '#102A43' }}
            >
              Browse Verified Properties
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <img
            src="/src/assets/images/hero_hargeisa_residence_1796729455727.jpg"
            alt="Somali residential architecture"
            referrerPolicy="no-referrer"
            className="w-full aspect-[16/10] object-cover rounded-xl border border-slate-200"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-slate-200">
        <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
          <ShieldCheck className="h-6 w-6 text-[#102A43]" />
          <h2 className="font-display font-bold text-lg text-[#102A43]">
            01. Verified Ownership & Approval
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every property submitted to {branding.systemName} passes administrative review before
            appearing in public search results.
          </p>
        </div>
        <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
          <MapPin className="h-6 w-6 text-[#102A43]" />
          <h2 className="font-display font-bold text-lg text-[#102A43]">
            02. Nationwide District Coverage
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Deep district-level coverage across Mogadishu, Hargeisa, Garowe, Galkayo, Bosaso,
            Kismayo, Baidoa, and Beledweyne.
          </p>
        </div>
        <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
          <Building2 className="h-6 w-6 text-[#102A43]" />
          <h2 className="font-display font-bold text-lg text-[#102A43]">
            03. Residential & Commercial Depth
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            From coastal family villas and urban flats to port warehouses, retail storefronts, and
            titled investment land.
          </p>
        </div>
      </div>

      <div className="p-6 bg-white border border-slate-200 rounded-xl">
        <h3 className="font-display font-bold text-lg text-[#102A43] mb-4">
          Supported Cities & Active Inventory
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {locations.map((l) => (
            <div key={l.id} className="flex items-center gap-2 text-sm text-slate-700">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>
                {l.city} ({l.availableCount ?? 50})
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
