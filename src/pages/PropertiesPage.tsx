import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { Property } from '../types';
import { PropertyCard } from '../components/PropertyCard';

interface PropertiesPageProps {
  forcedListingType?: 'Sale' | 'Rent';
}

export function PropertiesPage({ forcedListingType }: PropertiesPageProps) {
  const { route, locations, categories, branding } = useApp();

  const initialParams = useMemo(() => {
    const queryStr = route.includes('?') ? route.split('?')[1] : '';
    return new URLSearchParams(queryStr);
  }, [route]);

  const [city, setCity] = useState(initialParams.get('city') || '');
  const [district, setDistrict] = useState(initialParams.get('district') || '');
  const [category, setCategory] = useState(initialParams.get('category') || '');
  const [listingType, setListingType] = useState(
    forcedListingType || initialParams.get('listingType') || ''
  );
  const [minPrice, setMinPrice] = useState(initialParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(initialParams.get('maxPrice') || '');
  const [minBeds, setMinBeds] = useState(initialParams.get('minBeds') || '');
  const [minBaths, setMinBaths] = useState(initialParams.get('minBaths') || '');
  const [minArea, setMinArea] = useState(initialParams.get('minArea') || '');
  const [status, setStatus] = useState('Available');
  const [search, setSearch] = useState(initialParams.get('search') || '');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Sync URL query params if route changes via navigation
  useEffect(() => {
    const queryStr = route.includes('?') ? route.split('?')[1] : '';
    const sp = new URLSearchParams(queryStr);
    if (sp.has('city')) setCity(sp.get('city') || '');
    if (sp.has('category')) setCategory(sp.get('category') || '');
    if (sp.has('search')) setSearch(sp.get('search') || '');
    if (forcedListingType) {
      setListingType(forcedListingType);
    } else if (sp.has('listingType')) {
      setListingType(sp.get('listingType') || '');
    } else if (route === '/properties') {
      setListingType('');
    }
    setPage(1);
  }, [route, forcedListingType]);

  const selectedCityObj = locations.find((l) => l.city === city);
  const availableDistricts = selectedCityObj ? selectedCityObj.districts : [];

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    if (district) params.set('district', district);
    if (category) params.set('category', category);
    if (listingType) params.set('listingType', listingType);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (minBeds) params.set('minBeds', minBeds);
    if (minBaths) params.set('minBaths', minBaths);
    if (minArea) params.set('minArea', minArea);
    if (status) params.set('status', status);
    if (search.trim()) params.set('search', search.trim());
    params.set('sort', sort);
    params.set('page', String(page));
    params.set('limit', '12');

    apiRequest<{ items: Property[]; total: number; page: number; totalPages: number }>(
      `/api/public/properties?${params.toString()}`
    )
      .then((res) => {
        if (!active) return;
        setItems(res.items || []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load properties.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    city,
    district,
    category,
    listingType,
    minPrice,
    maxPrice,
    minBeds,
    minBaths,
    minArea,
    status,
    search,
    sort,
    page,
  ]);

  const resetFilters = () => {
    setCity('');
    setDistrict('');
    setCategory('');
    setListingType(forcedListingType || '');
    setMinPrice('');
    setMaxPrice('');
    setMinBeds('');
    setMinBaths('');
    setMinArea('');
    setStatus('Available');
    setSearch('');
    setSort('newest');
    setPage(1);
  };

  const pageTitle =
    forcedListingType === 'Sale'
      ? 'Properties for Sale Across Somalia'
      : forcedListingType === 'Rent'
        ? 'Properties for Rent Across Somalia'
        : 'All Properties Across Somalia';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold text-[#102A43]">{pageTitle}</h1>
          <p className="text-sm text-slate-600 tabular-nums">
            Showing {items.length} of {total.toLocaleString()} matching listings
            {city ? ` in ${city}` : ' nationwide'}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort properties"
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
          >
            <option value="newest">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="area_desc">Largest Area (m²)</option>
          </select>
        </div>
      </div>

      {/* City Quick Filter Strip */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setCity('');
            setDistrict('');
            setPage(1);
          }}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
            city === ''
              ? 'text-white border-transparent'
              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
          }`}
          style={city === '' ? { backgroundColor: branding.primaryColor || '#102A43' } : undefined}
        >
          All Cities
        </button>
        {locations.map((loc) => {
          const active = city === loc.city;
          return (
            <button
              key={loc.id}
              type="button"
              onClick={() => {
                setCity(loc.city);
                setDistrict('');
                setPage(1);
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors tabular-nums cursor-pointer ${
                active
                  ? 'text-white border-transparent'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
              style={active ? { backgroundColor: branding.primaryColor || '#102A43' } : undefined}
            >
              {loc.city} ({loc.availableCount ?? 50})
            </button>
          );
        })}
      </div>

      {/* Comprehensive Filter Panel */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#102A43]">
            <SlidersHorizontal className="h-4 w-4" />
            <span>Search & Filter Inventory</span>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#102A43] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Keyword, district, code..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#102A43]"
            />
          </div>

          <select
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              setPage(1);
            }}
            disabled={!city}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">{city ? `All ${city} Districts` : 'Select City for Districts'}</option>
            {availableDistricts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>

          {!forcedListingType && (
            <select
              value={listingType}
              onChange={(e) => {
                setListingType(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            >
              <option value="">Buy & Rent</option>
              <option value="Sale">For Sale</option>
              <option value="Rent">For Rent</option>
            </select>
          )}

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
          >
            <option value="Available">Available</option>
            <option value="Rented">Rented</option>
            <option value="Sold">Sold</option>
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Min Price ($)"
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums"
          />
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Max Price ($)"
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums"
          />
          <select
            value={minBeds}
            onChange={(e) => {
              setMinBeds(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
          >
            <option value="">Any Bedrooms</option>
            <option value="1">1+ Bedrooms</option>
            <option value="2">2+ Bedrooms</option>
            <option value="3">3+ Bedrooms</option>
            <option value="4">4+ Bedrooms</option>
            <option value="5">5+ Bedrooms</option>
          </select>
          <select
            value={minBaths}
            onChange={(e) => {
              setMinBaths(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
          >
            <option value="">Any Bathrooms</option>
            <option value="1">1+ Bathrooms</option>
            <option value="2">2+ Bathrooms</option>
            <option value="3">3+ Bathrooms</option>
            <option value="4">4+ Bathrooms</option>
          </select>
          <input
            type="number"
            min="0"
            value={minArea}
            onChange={(e) => {
              setMinArea(e.target.value);
              setPage(1);
            }}
            placeholder="Min Area (m²)"
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums"
          />
        </div>
      </div>

      {/* Results Grid */}
      {error ? (
        <div className="p-6 rounded-xl border border-rose-200 bg-rose-50 text-sm text-rose-700">
          {error}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="h-80 bg-slate-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="p-12 text-center bg-white border border-slate-200 rounded-xl space-y-3">
          <h3 className="font-display text-lg font-semibold text-[#102A43]">
            No matching properties found
          </h3>
          <p className="text-sm text-slate-600">
            Adjust your city, price ceiling, or category filters to explore more listings.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer"
            style={{ backgroundColor: branding.primaryColor || '#102A43' }}
          >
            Show All Listings
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((prop) => (
            <PropertyCard key={prop.id} property={prop} />
          ))}
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-slate-200">
          <p className="text-sm text-slate-600 tabular-nums">
            Page {page} of {totalPages} ({total} total results)
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
              .map((p, idx, arr) => (
                <span key={p} className="inline-flex items-center gap-1.5">
                  {idx > 0 && arr[idx - 1] !== p - 1 && (
                    <span className="px-1 text-slate-400">...</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setPage(p)}
                    className={`h-9 min-w-[36px] px-2.5 text-xs font-semibold rounded-lg border tabular-nums cursor-pointer ${
                      p === page
                        ? 'text-white border-transparent'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                    style={
                      p === page ? { backgroundColor: branding.primaryColor || '#102A43' } : undefined
                    }
                  >
                    {p}
                  </button>
                </span>
              ))}

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
