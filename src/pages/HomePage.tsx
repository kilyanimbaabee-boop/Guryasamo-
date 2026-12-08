import { useEffect, useState } from 'react';
import { ArrowRight, Building2, ChevronLeft, ChevronRight, MapPin, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { Property } from '../types';
import { PropertyCard } from '../components/PropertyCard';

export function HomePage() {
  const { homepage, branding, locations, categories, agents, navigate, t } = useApp();
  const [slideIdx, setSlideIdx] = useState(0);
  const [featuredProps, setFeaturedProps] = useState<Property[]>([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);

  // Quick search bar state
  const [searchCity, setSearchCity] = useState('');
  const [searchType, setSearchType] = useState('');
  const [searchCategory, setSearchCategory] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');

  const heroSlides =
    homepage.heroImages.length > 0
      ? [...homepage.heroImages].sort((a, b) => a.order - b.order)
      : [
          {
            id: 'fallback',
            url: '/src/assets/images/hero_somalia_villa_1796729455161.jpg',
            caption: 'Verified Somali Real Estate',
            order: 0,
          },
        ];

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  useEffect(() => {
    let active = true;
    setLoadingFeatured(true);
    apiRequest<{ items: Property[] }>('/api/public/properties?featured=1&limit=8')
      .then((res) => {
        if (active) setFeaturedProps(res.items || []);
      })
      .catch(() => {
        if (active) setFeaturedProps([]);
      })
      .finally(() => {
        if (active) setLoadingFeatured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchCity) params.set('city', searchCity);
    if (searchType) params.set('listingType', searchType);
    if (searchCategory) params.set('category', searchCategory);
    if (searchKeyword.trim()) params.set('search', searchKeyword.trim());
    const qs = params.toString();
    navigate(qs ? `/properties?${qs}` : '/properties');
  };

  const currentSlide = heroSlides[slideIdx % heroSlides.length];

  return (
    <div>
      {/* Hero Section with Admin-Customizable Image Slider */}
      <section className="relative min-h-[540px] lg:min-h-[620px] flex items-end overflow-hidden bg-[#102A43]">
        <img
          src={currentSlide.url}
          alt={currentSlide.caption || homepage.headline}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-slate-950/20" />

        {heroSlides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setSlideIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
              }
              aria-label="Previous hero image"
              className="absolute left-4 top-1/2 -translate-y-1/2 z-20 h-10 w-10 rounded-lg bg-black/40 text-white hover:bg-black/65 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setSlideIdx((prev) => (prev + 1) % heroSlides.length)}
              aria-label="Next hero image"
              className="absolute right-4 top-1/2 -translate-y-1/2 z-20 h-10 w-10 rounded-lg bg-black/40 text-white hover:bg-black/65 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16 space-y-8">
          <div className="max-w-3xl space-y-4">
            <h1
              className="font-display font-bold text-white tracking-tight leading-[1.12]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
            >
              {homepage.headline}
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              {homepage.subtitle}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate(homepage.buttonDestination || '/properties')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg text-[#102A43] transition-opacity hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: branding.secondaryColor || '#D4AF37' }}
              >
                <span>{homepage.buttonText || 'Explore Properties'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              {currentSlide.caption && (
                <span className="text-xs sm:text-sm text-slate-200">{currentSlide.caption}</span>
              )}
            </div>
          </div>

          {/* Integrated Search Bar */}
          <form
            onSubmit={handleQuickSearch}
            className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
          >
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="District, keyword, or code..."
              className="px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#102A43]"
            />

            <select
              value={searchCity}
              onChange={(e) => setSearchCity(e.target.value)}
              className="px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#102A43]"
            >
              <option value="">{t('hero_search_city')}</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.city}>
                  {loc.city} ({loc.availableCount ?? 50}+)
                </option>
              ))}
            </select>

            <select
              value={searchType}
              onChange={(e) => setSearchType(e.target.value)}
              className="px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#102A43]"
            >
              <option value="">{t('hero_search_type')}</option>
              <option value="Sale">{t('for_sale')}</option>
              <option value="Rent">{t('for_rent')}</option>
            </select>

            <select
              value={searchCategory}
              onChange={(e) => setSearchCategory(e.target.value)}
              className="px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#102A43]"
            >
              <option value="">{t('hero_search_category')}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer hover:opacity-95"
              style={{ backgroundColor: branding.primaryColor || '#102A43' }}
            >
              <Search className="h-4 w-4" />
              <span>{t('hero_search_btn')}</span>
            </button>
          </form>
        </div>
      </section>

      {/* Cities Coverage Grid */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102A43]">
              {t('cities_heading')}
            </h2>
            <p className="text-sm sm:text-base text-slate-600">{t('cities_sub')}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/properties')}
            className="text-sm font-semibold text-[#102A43] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>{t('all_properties')}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {locations.map((loc) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => navigate(`/properties?city=${encodeURIComponent(loc.city)}`)}
              className="text-left p-5 bg-white border border-slate-200 rounded-xl hover:border-[#102A43] transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-display font-bold text-lg text-[#102A43] group-hover:underline">
                  {loc.city}
                </span>
                <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
              </div>
              <p className="text-xs text-slate-500 mb-3">
                {loc.somaliName} · {loc.region}
              </p>
              <div className="text-xs font-semibold text-[#102A43] tabular-nums">
                {loc.availableCount ?? 50} {t('available_listings')}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Properties */}
      <section className="bg-slate-50 border-y border-slate-200 py-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102A43]">
                {t('featured_heading')}
              </h2>
              <p className="text-sm sm:text-base text-slate-600">{t('featured_sub')}</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/buy')}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 bg-white text-[#102A43] rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                {t('nav_buy')}
              </button>
              <button
                type="button"
                onClick={() => navigate('/rent')}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 bg-white text-[#102A43] rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                {t('nav_rent')}
              </button>
            </div>
          </div>

          {loadingFeatured ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProps.map((prop) => (
                <PropertyCard key={prop.id} property={prop} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Property Categories */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102A43] mb-8">
          {t('categories_heading')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/properties?category=${encodeURIComponent(cat.name)}`)}
              className="text-left p-5 bg-white border border-slate-200 rounded-xl hover:border-[#102A43] transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-display font-semibold text-base text-[#102A43]">
                  {cat.name}
                </span>
                <Building2 className="h-4 w-4 text-slate-400" />
              </div>
              <p className="text-xs text-slate-500 mb-2">{cat.somaliName}</p>
              <p className="text-xs text-slate-600 line-clamp-2 mb-3">{cat.description}</p>
              <span className="text-xs font-semibold text-[#102A43] tabular-nums">
                {cat.availableCount ?? 0} {t('available_listings')}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Agents Spotlight */}
      {agents.length > 0 && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-6">
          <div className="border-t border-slate-200 pt-14 flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#102A43]">
                Trusted Somali Property Advisors
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Verified regional brokers assisting buyers, tenants, and investors nationwide.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/agents')}
              className="text-sm font-semibold text-[#102A43] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>View All Agents</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {agents.slice(0, 4).map((ag) => (
              <div key={ag.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-3.5">
                  <img
                    src={ag.photoUrl}
                    alt={ag.name}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-lg object-cover bg-slate-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <h3 className="font-display font-semibold text-sm text-[#102A43] truncate">
                      {ag.name}
                    </h3>
                    <p className="text-xs text-slate-500 truncate">{ag.title}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-600">
                  {ag.city} · {ag.languages}
                </p>
                <p className="text-xs font-mono text-slate-700 tabular-nums">{ag.phone}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
