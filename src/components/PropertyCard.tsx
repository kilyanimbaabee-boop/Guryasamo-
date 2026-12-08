import { useState } from 'react';
import { Building2, Heart, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Property } from '../types';

interface PropertyCardProps {
  property: Property;
}

export function PropertyCard({ property }: PropertyCardProps) {
  const { navigate, branding, savedIds, toggleSaved, t } = useApp();
  const [imgFailed, setImgFailed] = useState(false);

  const primaryImage = property.images[0] || '';
  const isSaved = savedIds.has(property.id);

  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(property.price);

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-colors hover:border-slate-300">
      {/* Image frame */}
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        {primaryImage && !imgFailed ? (
          <img
            src={primaryImage}
            alt={property.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500 p-4 text-center">
            <Building2 className="h-9 w-9 mb-2 text-slate-400" />
            <span className="text-xs font-medium text-slate-600 line-clamp-1">{property.title}</span>
          </div>
        )}

        {/* Single crisp corner listing-type tag */}
        <span
          className="absolute top-3 left-3 px-2.5 py-1 text-xs font-semibold text-white rounded-sm tracking-tight"
          style={{
            backgroundColor:
              property.listingType === 'Sale'
                ? branding.primaryColor || '#102A43'
                : '#0F766E',
          }}
        >
          {property.listingType === 'Sale' ? t('for_sale') : t('for_rent')}
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void toggleSaved(property.id);
          }}
          aria-label={isSaved ? 'Remove from saved properties' : 'Save property'}
          className="absolute top-3 right-3 h-9 w-9 rounded-md bg-white/95 border border-slate-200 flex items-center justify-center text-slate-700 hover:text-rose-600 transition-colors cursor-pointer"
        >
          <Heart className={`h-4 w-4 ${isSaved ? 'fill-rose-600 text-rose-600' : ''}`} />
        </button>
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          {/* Unboxed typographic metadata */}
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700">{property.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{property.propertyCode}</span>
          </div>

          <h3 className="font-display font-semibold text-base text-[#102A43] leading-snug line-clamp-2">
            <button
              type="button"
              onClick={() => navigate(`/properties/${property.id}`)}
              className="text-left hover:underline cursor-pointer"
            >
              {property.title}
            </button>
          </h3>

          <p className="flex items-center gap-1.5 text-sm text-slate-600">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              {property.district}, {property.city}
            </span>
          </p>
        </div>

        <div className="space-y-3 pt-3 border-t border-slate-100">
          {/* Clean unboxed spec row */}
          <div className="flex items-center gap-2.5 text-xs text-slate-600 tabular-nums">
            {property.bedrooms > 0 && (
              <>
                <span>
                  {property.bedrooms} {t('beds')}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            {property.bathrooms > 0 && (
              <>
                <span>
                  {property.bathrooms} {t('baths')}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>
              {property.areaSqm.toLocaleString()} {t('sqm')}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="font-display font-bold text-lg text-[#102A43] tabular-nums">
              {formattedPrice}
              {property.listingType === 'Rent' && (
                <span className="text-xs font-normal text-slate-500 ml-0.5">
                  {t('per_month')}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate(`/properties/${property.id}`)}
              className="px-3.5 py-2 text-xs font-semibold text-white rounded-lg transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
              style={{ backgroundColor: branding.primaryColor || '#102A43' }}
            >
              {t('view_details')}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
