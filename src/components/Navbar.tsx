import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark } from './BrandMark';

export function Navbar() {
  const { route, navigate, user, branding, t } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentPath = route.split('?')[0];

  const navItems = [
    { label: t('nav_properties'), path: '/properties' },
    { label: t('nav_buy'), path: '/buy' },
    { label: t('nav_rent'), path: '/rent' },
    { label: t('nav_agents'), path: '/agents' },
    { label: t('nav_contact'), path: '/contact' },
  ];

  const handleNav = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  const primaryCtaLabel = user
    ? user.role === 'ADMIN'
      ? t('nav_admin')
      : t('nav_dashboard')
    : t('nav_dashboard');

  const primaryCtaTarget = user
    ? user.role === 'ADMIN'
      ? '/admin'
      : '/dashboard'
    : '/login';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="text-left focus-visible:outline-2 focus-visible:outline-offset-4 rounded shrink-0 cursor-pointer"
        >
          <BrandMark size="md" />
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const active = currentPath === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNav(item.path)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#102A43] border-b-2'
                    : 'text-slate-600 hover:text-[#102A43]'
                }`}
                style={active ? { borderColor: branding.secondaryColor || '#D4AF37', color: branding.primaryColor || '#102A43' } : undefined}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav(primaryCtaTarget)}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white rounded-lg transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
            style={{ backgroundColor: branding.primaryColor || '#102A43' }}
          >
            {primaryCtaLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center h-11 w-11 rounded-lg border border-slate-200 text-slate-700"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => handleNav(item.path)}
              className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav('/about')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
          >
            {t('nav_about')}
          </button>
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => handleNav(primaryCtaTarget)}
              className="w-full py-2.5 px-4 text-sm font-medium text-white rounded-lg"
              style={{ backgroundColor: branding.primaryColor || '#102A43' }}
            >
              {primaryCtaLabel}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
