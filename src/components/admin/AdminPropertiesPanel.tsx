import { useCallback, useEffect, useState } from 'react';
import { Check, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import type { Property } from '../../types';
import { ImageUploader } from '../ImageUploader';

interface AdminPropertiesPanelProps {
  onChanged: () => void;
}

export function AdminPropertiesPanel({ onChanged }: AdminPropertiesPanelProps) {
  const { locations, categories, agents, branding } = useApp();
  const [items, setItems] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [cityFilter, setCityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  // Add / Edit form modal state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Houses');
  const [listingType, setListingType] = useState<'Sale' | 'Rent'>('Sale');
  const [price, setPrice] = useState('');
  const [city, setCity] = useState('Mogadishu');
  const [district, setDistrict] = useState('Hodan');
  const [address, setAddress] = useState('');
  const [areaSqm, setAreaSqm] = useState('220');
  const [bedrooms, setBedrooms] = useState('4');
  const [bathrooms, setBathrooms] = useState('3');
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [agentId, setAgentId] = useState<string>('');
  const [status, setStatus] = useState('Available');
  const [featured, setFeatured] = useState(false);
  const [images, setImages] = useState<string[]>([
    '/src/assets/images/hero_somalia_villa_1796729455161.jpg',
  ]);
  const [facilitiesText, setFacilitiesText] = useState('Solar Power, Borehole Water, 24/7 Security');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (cityFilter) params.set('city', cityFilter);
    if (categoryFilter) params.set('category', categoryFilter);
    if (statusFilter) params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());
    params.set('page', String(page));
    params.set('limit', '15');

    try {
      const res = await apiRequest<{ items: Property[]; total: number; totalPages: number }>(
        `/api/admin/properties?${params.toString()}`
      );
      setItems(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } finally {
      setLoading(false);
    }
  }, [cityFilter, categoryFilter, statusFilter, search, page]);

  useEffect(() => {
    void loadProperties();
  }, [loadProperties]);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategory(categories[0]?.name || 'Houses');
    setListingType('Sale');
    setPrice('');
    setCity(locations[0]?.city || 'Mogadishu');
    setDistrict(locations[0]?.districts[0] || 'Hodan');
    setAddress('');
    setAreaSqm('220');
    setBedrooms('4');
    setBathrooms('3');
    setOwnerName('');
    setOwnerPhone('');
    setAgentId('');
    setStatus('Available');
    setFeatured(false);
    setImages(['/src/assets/images/hero_somalia_villa_1796729455161.jpg']);
    setFacilitiesText('Solar Power, Borehole Water, 24/7 Security');
    setFormError('');
    setShowForm(true);
  };

  const openEdit = (p: Property) => {
    setEditingId(p.id);
    setTitle(p.title);
    setDescription(p.description);
    setCategory(p.category);
    setListingType(p.listingType);
    setPrice(String(p.price));
    setCity(p.city);
    setDistrict(p.district);
    setAddress(p.address);
    setAreaSqm(String(p.areaSqm));
    setBedrooms(String(p.bedrooms));
    setBathrooms(String(p.bathrooms));
    setOwnerName(p.ownerName);
    setOwnerPhone(p.ownerPhone);
    setAgentId(p.agentId ? String(p.agentId) : '');
    setStatus(p.status);
    setFeatured(p.featured);
    setImages(p.images.length ? p.images : ['/src/assets/images/hero_somalia_villa_1796729455161.jpg']);
    setFacilitiesText(p.facilities.join(', '));
    setFormError('');
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        title,
        description,
        category,
        listingType,
        price: Number(price),
        city,
        district,
        address,
        areaSqm: Number(areaSqm) || 0,
        bedrooms: Number(bedrooms) || 0,
        bathrooms: Number(bathrooms) || 0,
        ownerName,
        ownerPhone,
        agentId: agentId ? Number(agentId) : null,
        status,
        featured,
        images,
        facilities: facilitiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (editingId) {
        await apiRequest(`/api/admin/properties/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/admin/properties', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setShowForm(false);
      await loadProperties();
      onChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save property.');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: number, nextStatus: string) => {
    await apiRequest(`/api/admin/properties/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadProperties();
    onChanged();
  };

  const handleDelete = async (id: number) => {
    await apiRequest(`/api/admin/properties/${id}`, { method: 'DELETE' });
    await loadProperties();
    onChanged();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#102A43]">Property Management</h2>
          <p className="text-sm text-slate-600 tabular-nums">
            {total.toLocaleString()} properties matching current filters.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer"
          style={{ backgroundColor: branding.primaryColor || '#102A43' }}
        >
          <Plus className="h-4 w-4" />
          <span>Add Property</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search title, code, district..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <select
          value={cityFilter}
          onChange={(e) => {
            setCityFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Cities</option>
          {locations.map((l) => (
            <option key={l.id} value={l.city}>
              {l.city}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Statuses</option>
          <option value="Available">Available</option>
          <option value="Pending Approval">Pending Approval</option>
          <option value="Rented">Rented</option>
          <option value="Sold">Sold</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {/* Add / Edit Property Form */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-300 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="font-display font-bold text-lg text-[#102A43]">
              {editingId ? 'Edit Property Listing' : 'Add New Property'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {formError && <p className="text-sm text-rose-600">{formError}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Property Title"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={listingType}
              onChange={(e) => setListingType(e.target.value as 'Sale' | 'Rent')}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Sale">Sale</option>
              <option value="Rent">Rent</option>
            </select>
            <input
              type="number"
              required
              min="1"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Price (USD)"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
            />
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {locations.map((l) => (
                <option key={l.id} value={l.city}>
                  {l.city}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="District"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street Address"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="number"
              min="0"
              value={areaSqm}
              onChange={(e) => setAreaSqm(e.target.value)}
              placeholder="Area (m²)"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="0"
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                placeholder="Beds"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
              <input
                type="number"
                min="0"
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
                placeholder="Baths"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Owner Name"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={ownerPhone}
              onChange={(e) => setOwnerPhone(e.target.value)}
              placeholder="Owner Phone"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">Assign Agent (Optional)</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.city})
                </option>
              ))}
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Available">Available</option>
              <option value="Pending Approval">Pending Approval</option>
              <option value="Rented">Rented</option>
              <option value="Sold">Sold</option>
              <option value="Rejected">Rejected</option>
            </select>
            <label className="flex items-center gap-2 text-sm text-slate-700 px-2">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
              />
              <span>Featured Listing</span>
            </label>
          </div>

          <input
            type="text"
            value={facilitiesText}
            onChange={(e) => setFacilitiesText(e.target.value)}
            placeholder="Comma-separated facilities (Solar Power, Borehole Water...)"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />

          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Full description..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <ImageUploader
                label="Upload Property Photo"
                onUploaded={(url) => setImages((prev) => [url, ...prev])}
              />
              <span className="text-xs text-slate-500">{images.length} photo(s)</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {images.map((url, idx) => (
                <div key={`${url}-${idx}`} className="relative">
                  <img
                    src={url}
                    alt="Property"
                    referrerPolicy="no-referrer"
                    className="h-16 w-24 object-cover rounded border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-rose-600 text-white text-xs flex items-center justify-center cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer"
              style={{ backgroundColor: branding.primaryColor || '#102A43' }}
            >
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Property'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2.5 text-sm font-medium border border-slate-300 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Code</th>
                <th className="py-3 px-4 font-semibold">Title & Location</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold text-right">Price</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading properties...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No properties found.
                  </td>
                </tr>
              ) : (
                items.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {p.propertyCode}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#102A43] line-clamp-1">{p.title}</div>
                      <div className="text-xs text-slate-500">
                        {p.district}, {p.city} · {p.listingType}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {p.category}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap">
                      ${p.price.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          p.status === 'Available'
                            ? 'text-emerald-700'
                            : p.status === 'Pending Approval'
                              ? 'text-amber-700'
                              : p.status === 'Rejected'
                                ? 'text-rose-700'
                                : 'text-slate-600'
                        }
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {p.status !== 'Available' && (
                          <button
                            type="button"
                            onClick={() => void updateStatus(p.id, 'Available')}
                            title="Approve / Mark Available"
                            className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        )}
                        {p.status === 'Pending Approval' && (
                          <button
                            type="button"
                            onClick={() => void updateStatus(p.id, 'Rejected')}
                            title="Reject"
                            className="p-1.5 text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          title="Edit"
                          className="p-1.5 text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(p.id)}
                          title="Delete"
                          className="p-1.5 text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span className="tabular-nums">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
