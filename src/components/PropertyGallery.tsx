import { useState } from 'react';
import { Building2, ChevronLeft, ChevronRight } from 'lucide-react';

interface PropertyGalleryProps {
  images: string[];
  title: string;
}

export function PropertyGallery({ images, title }: PropertyGalleryProps) {
  const validImages = images.length > 0 ? images : [''];
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedMap, setFailedMap] = useState<Record<number, boolean>>({});

  const currentUrl = validImages[activeIndex] || '';

  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/10] bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
        {currentUrl && !failedMap[activeIndex] ? (
          <img
            src={currentUrl}
            alt={`${title} — view ${activeIndex + 1}`}
            referrerPolicy="no-referrer"
            onError={() => setFailedMap((prev) => ({ ...prev, [activeIndex]: true }))}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-500">
            <Building2 className="h-12 w-12 mb-2 text-slate-400" />
            <span className="text-sm font-medium">{title}</span>
          </div>
        )}

        {validImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev - 1 + validImages.length) % validImages.length)
              }
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-lg bg-white/90 border border-slate-200 flex items-center justify-center text-slate-800 hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % validImages.length)}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-lg bg-white/90 border border-slate-200 flex items-center justify-center text-slate-800 hover:bg-white cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {validImages.length > 1 && (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
          {validImages.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-colors cursor-pointer ${
                idx === activeIndex ? 'border-[#102A43]' : 'border-transparent opacity-75 hover:opacity-100'
              }`}
            >
              {url && !failedMap[idx] ? (
                <img
                  src={url}
                  alt={`${title} thumbnail ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-slate-200 flex items-center justify-center">
                  <Building2 className="h-4 w-4 text-slate-400" />
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
