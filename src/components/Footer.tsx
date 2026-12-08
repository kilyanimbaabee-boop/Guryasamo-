import { Mail, MapPin, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark } from './BrandMark';

export function Footer() {
  const { branding, general, locations, navigate, lang, setLang, t } = useApp();

  return (
    <footer
      className="text-white mt-20 border-t border-slate-800"
      style={{ backgroundColor: branding.primaryColor || '#102A43' }}
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Summary */}
          <div className="space-y-4">
            <BrandMark inverted size="md" />
            <p className="text-sm text-slate-300 leading-relaxed max-w-xs">
              {branding.tagline}
            </p>
            <div className="inline-flex items-center gap-1 p-1 bg-white/10 rounded-lg">
              <button
                type="button"
                onClick={() => setLang('so')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  lang === 'so' ? 'bg-white text-[#102A43]' : 'text-slate-200 hover:text-white'
                }`}
              >
                Soomaali
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  lang === 'en' ? 'bg-white text-[#102A43]' : 'text-slate-200 hover:text-white'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Platform</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <button type="button" onClick={() => navigate('/properties')} className="hover:text-white cursor-pointer">
                  {t('nav_properties')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/buy')} className="hover:text-white cursor-pointer">
                  {t('nav_buy')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/rent')} className="hover:text-white cursor-pointer">
                  {t('nav_rent')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/agents')} className="hover:text-white cursor-pointer">
                  {t('nav_agents')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/about')} className="hover:text-white cursor-pointer">
                  {t('nav_about')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/login')} className="hover:text-white cursor-pointer">
                  {t('nav_dashboard')} / {t('nav_login')}
                </button>
              </li>
            </ul>
          </div>

          {/* Cities */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Somalia Coverage</h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-slate-300">
              {locations.slice(0, 8).map((loc) => (
                <li key={loc.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/properties?city=${encodeURIComponent(loc.city)}`)}
                    className="hover:text-white text-left cursor-pointer"
                  >
                    {loc.city}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Office & Contact</h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0" style={{ color: branding.secondaryColor || '#D4AF37' }} />
                <span>{general.officeAddress}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0" style={{ color: branding.secondaryColor || '#D4AF37' }} />
                <a href={`tel:${general.contactPhone}`} className="hover:text-white tabular-nums">
                  {general.contactPhone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0" style={{ color: branding.secondaryColor || '#D4AF37' }} />
                <a href={`mailto:${general.email}`} className="hover:text-white">
                  {general.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-300">
          <p>{branding.footerText}</p>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => navigate('/contact')} className="hover:text-white cursor-pointer">
              {t('nav_contact')}
            </button>
            <button type="button" onClick={() => navigate('/login?mode=admin')} className="hover:text-white cursor-pointer">
              Admin Portal
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
