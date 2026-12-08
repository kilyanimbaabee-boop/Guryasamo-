import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Star, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { HomepageSettings } from '../types';
import { ImageUploader } from './ImageUploader';

export function HomepageImageEditor() {
  const { homepage, branding, refreshSettings } = useApp();
  const [form, setForm] = useState<HomepageSettings>(homepage);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(homepage);
  }, [homepage]);

  const moveImage = (index: number, direction: 'up' | 'down' | 'first') => {
    setForm((prev) => {
      const list = [...prev.heroImages];
      if (direction === 'first') {
        const [item] = list.splice(index, 1);
        list.unshift(item);
      } else if (direction === 'up' && index > 0) {
        [list[index - 1], list[index]] = [list[index], list[index - 1]];
      } else if (direction === 'down' && index < list.length - 1) {
        [list[index], list[index + 1]] = [list[index + 1], list[index]];
      }
      return {
        ...prev,
        heroImages: list.map((item, idx) => ({ ...item, order: idx })),
      };
    });
  };

  const replaceImage = (index: number, newUrl: string) => {
    setForm((prev) => ({
      ...prev,
      heroImages: prev.heroImages.map((img, i) => (i === index ? { ...img, url: newUrl } : img)),
    }));
  };

  const removeImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      heroImages: prev.heroImages
        .filter((_, i) => i !== index)
        .map((img, idx) => ({ ...img, order: idx })),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    setError('');
    setSaving(true);
    try {
      await apiRequest('/api/admin/settings/homepage', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      await refreshSettings();
      setNotice('Homepage hero images and copy saved successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save homepage settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="font-display text-xl font-bold text-[#102A43]">
          Homepage Hero & Slider Management
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Upload, replace, remove, reorder hero photographs, and customize the main homepage call to
          action.
        </p>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Homepage Headline
          </label>
          <input
            type="text"
            required
            value={form.headline}
            onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Homepage Subtitle
          </label>
          <textarea
            rows={2}
            required
            value={form.subtitle}
            onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Button Text
            </label>
            <input
              type="text"
              required
              value={form.buttonText}
              onChange={(e) => setForm((f) => ({ ...f, buttonText: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Button Destination
            </label>
            <select
              value={form.buttonDestination}
              onChange={(e) => setForm((f) => ({ ...f, buttonDestination: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="/properties">All Properties (/properties)</option>
              <option value="/buy">Buy Properties (/buy)</option>
              <option value="/rent">Rent Properties (/rent)</option>
              <option value="/agents">Agents Directory (/agents)</option>
              <option value="/contact">Contact Us (/contact)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Hero Image Carousel List */}
      <div className="space-y-3 pt-4 border-t border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display font-semibold text-base text-[#102A43]">
            Hero Carousel Images ({form.heroImages.length})
          </h3>
          <ImageUploader
            label="Add Hero Image"
            onUploaded={(url) =>
              setForm((prev) => ({
                ...prev,
                heroImages: [
                  ...prev.heroImages,
                  {
                    id: `hero-${Date.now()}`,
                    url,
                    caption: 'New Featured Showcase',
                    order: prev.heroImages.length,
                  },
                ],
              }))
            }
          />
        </div>

        <div className="space-y-3">
          {form.heroImages.map((img, idx) => (
            <div
              key={img.id}
              className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center gap-4"
            >
              <img
                src={img.url}
                alt={img.caption || `Hero ${idx + 1}`}
                referrerPolicy="no-referrer"
                className="h-20 w-32 object-cover rounded-lg bg-slate-200 shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="text-xs font-semibold text-slate-500">
                  {idx === 0 ? 'Slide 1 (Primary First Image)' : `Slide ${idx + 1}`}
                </div>
                <input
                  type="text"
                  value={img.caption}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      heroImages: prev.heroImages.map((item, i) =>
                        i === idx ? { ...item, caption: e.target.value } : item
                      ),
                    }))
                  }
                  placeholder="Slide caption..."
                  className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <ImageUploader
                  label="Replace"
                  onUploaded={(url) => replaceImage(idx, url)}
                />
                {idx > 0 && (
                  <button
                    type="button"
                    onClick={() => moveImage(idx, 'first')}
                    title="Set as first image"
                    className="p-2 border border-slate-300 bg-white rounded-lg text-amber-600 hover:bg-amber-50 cursor-pointer"
                  >
                    <Star className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveImage(idx, 'up')}
                  className="p-2 border border-slate-300 bg-white rounded-lg text-slate-700 disabled:opacity-40 cursor-pointer"
                  aria-label="Move up"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === form.heroImages.length - 1}
                  onClick={() => moveImage(idx, 'down')}
                  className="p-2 border border-slate-300 bg-white rounded-lg text-slate-700 disabled:opacity-40 cursor-pointer"
                  aria-label="Move down"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  className="p-2 border border-rose-200 bg-white rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                  aria-label="Remove image"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="px-6 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer disabled:opacity-50"
        style={{ backgroundColor: branding.primaryColor || '#102A43' }}
      >
        {saving ? 'Saving...' : 'Save Homepage Settings'}
      </button>
    </form>
  );
}
