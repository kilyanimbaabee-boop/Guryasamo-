import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { BrandingSettings } from '../types';
import { ImageUploader } from './ImageUploader';

export function BrandingEditor() {
  const { branding, refreshSettings } = useApp();
  const [form, setForm] = useState<BrandingSettings>(branding);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(branding);
  }, [branding]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    setError('');
    setSaving(true);
    try {
      await apiRequest('/api/admin/settings/branding', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      await refreshSettings();
      setNotice('Branding settings saved and applied across the entire platform.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save branding settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="font-display text-xl font-bold text-[#102A43]">
          Logo & Brand Identity Settings
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Changes saved here immediately update the navigation bar, login portal, dashboards,
          footer, and browser tab icon.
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

      {/* Logo & Favicon Uploads */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
          <div className="text-xs font-semibold text-slate-700">System Logo</div>
          <div className="flex items-center gap-4">
            {form.logoUrl ? (
              <img
                src={form.logoUrl}
                alt="Uploaded logo preview"
                referrerPolicy="no-referrer"
                className="h-14 w-14 object-contain bg-white border border-slate-200 rounded-lg p-1"
              />
            ) : (
              <div className="h-14 w-14 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-xs text-slate-400">
                Default
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <ImageUploader
                label={form.logoUrl ? 'Replace Logo' : 'Upload Logo'}
                onUploaded={(url) => setForm((f) => ({ ...f, logoUrl: url }))}
              />
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, logoUrl: '' }))}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-rose-700 border border-rose-200 bg-white rounded-lg hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
          <div className="text-xs font-semibold text-slate-700">Browser Favicon</div>
          <div className="flex items-center gap-4">
            {form.faviconUrl ? (
              <img
                src={form.faviconUrl}
                alt="Favicon preview"
                referrerPolicy="no-referrer"
                className="h-12 w-12 object-contain bg-white border border-slate-200 rounded-lg p-1"
              />
            ) : (
              <div className="h-12 w-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-xs text-slate-400">
                None
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <ImageUploader
                label={form.faviconUrl ? 'Replace Favicon' : 'Upload Favicon'}
                onUploaded={(url) => setForm((f) => ({ ...f, faviconUrl: url }))}
              />
              {form.faviconUrl && (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, faviconUrl: '' }))}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-rose-700 border border-rose-200 bg-white rounded-lg hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Text & Colors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">System Name</label>
          <input
            type="text"
            required
            value={form.systemName}
            onChange={(e) => setForm((f) => ({ ...f, systemName: e.target.value }))}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tagline</label>
          <input
            type="text"
            required
            value={form.tagline}
            onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Primary Brand Color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={form.primaryColor}
              onChange={(e) => setForm((f) => ({ ...f, primaryColor: e.target.value }))}
              className="h-10 w-14 border border-slate-300 rounded cursor-pointer"
            />
            <input
              type="text"
              value={form.primaryColor}
              onChange={(e) => setForm((f) => ({ ...f, primaryColor: e.target.value }))}
              className="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Secondary Accent Color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={form.secondaryColor}
              onChange={(e) => setForm((f) => ({ ...f, secondaryColor: e.target.value }))}
              className="h-10 w-14 border border-slate-300 rounded cursor-pointer"
            />
            <input
              type="text"
              value={form.secondaryColor}
              onChange={(e) => setForm((f) => ({ ...f, secondaryColor: e.target.value }))}
              className="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Background Color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={form.backgroundColor}
              onChange={(e) => setForm((f) => ({ ...f, backgroundColor: e.target.value }))}
              className="h-10 w-14 border border-slate-300 rounded cursor-pointer"
            />
            <input
              type="text"
              value={form.backgroundColor}
              onChange={(e) => setForm((f) => ({ ...f, backgroundColor: e.target.value }))}
              className="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">Footer Text</label>
        <input
          type="text"
          value={form.footerText}
          onChange={(e) => setForm((f) => ({ ...f, footerText: e.target.value }))}
          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="px-6 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer disabled:opacity-50"
        style={{ backgroundColor: form.primaryColor || '#102A43' }}
      >
        {saving ? 'Saving...' : 'Save Branding Settings'}
      </button>
    </form>
  );
}
