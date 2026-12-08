import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import type { AgentItem, CategoryItem, CustomerItem, InquiryItem, LocationItem } from '../../types';
import { ImageUploader } from '../ImageUploader';

interface AdminDirectoryPanelProps {
  section: 'agents' | 'customers' | 'categories' | 'locations' | 'inquiries';
  onChanged: () => void;
}

export function AdminDirectoryPanel({ section, onChanged }: AdminDirectoryPanelProps) {
  const { branding, locations: publicLocations, refreshMeta } = useApp();

  const [agents, setAgents] = useState<AgentItem[]>([]);
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Agent form
  const [agName, setAgName] = useState('');
  const [agTitle, setAgTitle] = useState('Property Advisor');
  const [agCity, setAgCity] = useState('Mogadishu');
  const [agPhone, setAgPhone] = useState('');
  const [agEmail, setAgEmail] = useState('');
  const [agPhoto, setAgPhoto] = useState('/src/assets/images/hero_somalia_villa_1796729455161.jpg');

  // Customer form
  const [cuName, setCuName] = useState('');
  const [cuPhone, setCuPhone] = useState('');
  const [cuEmail, setCuEmail] = useState('');
  const [cuCity, setCuCity] = useState('Mogadishu');
  const [cuInterest, setCuInterest] = useState<'Buy' | 'Rent' | 'Sell' | 'Invest'>('Buy');
  const [cuBudget, setCuBudget] = useState('');
  const [cuNotes, setCuNotes] = useState('');

  // Category form
  const [catName, setCatName] = useState('');
  const [catSomali, setCatSomali] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Location form
  const [locCity, setLocCity] = useState('');
  const [locSomali, setLocSomali] = useState('');
  const [locRegion, setLocRegion] = useState('');
  const [locDistricts, setLocDistricts] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (section === 'agents') {
        const res = await apiRequest<{ agents: AgentItem[] }>('/api/admin/agents');
        setAgents(res.agents || []);
      } else if (section === 'customers') {
        const res = await apiRequest<{ customers: CustomerItem[] }>('/api/admin/customers');
        setCustomers(res.customers || []);
      } else if (section === 'categories') {
        const res = await apiRequest<{ categories: CategoryItem[] }>('/api/admin/categories');
        setCategories(res.categories || []);
      } else if (section === 'locations') {
        const res = await apiRequest<{ locations: LocationItem[] }>('/api/admin/locations');
        setLocations(res.locations || []);
      } else if (section === 'inquiries') {
        const res = await apiRequest<{ inquiries: InquiryItem[] }>('/api/admin/inquiries');
        setInquiries(res.inquiries || []);
      }
    } finally {
      setLoading(false);
    }
  }, [section]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Handlers
  const createAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/agents', {
      method: 'POST',
      body: JSON.stringify({
        name: agName,
        title: agTitle,
        city: agCity,
        phone: agPhone,
        email: agEmail,
        photoUrl: agPhoto,
      }),
    });
    setAgName('');
    setAgPhone('');
    setAgEmail('');
    await loadData();
    await refreshMeta();
    onChanged();
  };

  const deleteAgent = async (id: number) => {
    await apiRequest(`/api/admin/agents/${id}`, { method: 'DELETE' });
    await loadData();
    await refreshMeta();
    onChanged();
  };

  const createCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/customers', {
      method: 'POST',
      body: JSON.stringify({
        name: cuName,
        phone: cuPhone,
        email: cuEmail,
        city: cuCity,
        interestType: cuInterest,
        budgetUsd: Number(cuBudget) || 0,
        notes: cuNotes,
      }),
    });
    setCuName('');
    setCuPhone('');
    setCuEmail('');
    setCuBudget('');
    setCuNotes('');
    await loadData();
    onChanged();
  };

  const updateCustomerStatus = async (id: number, status: string) => {
    await apiRequest(`/api/admin/customers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadData();
  };

  const deleteCustomer = async (id: number) => {
    await apiRequest(`/api/admin/customers/${id}`, { method: 'DELETE' });
    await loadData();
    onChanged();
  };

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ name: catName, somaliName: catSomali, description: catDesc }),
    });
    setCatName('');
    setCatSomali('');
    setCatDesc('');
    await loadData();
    await refreshMeta();
  };

  const toggleCategory = async (c: CategoryItem) => {
    await apiRequest(`/api/admin/categories/${c.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    await loadData();
    await refreshMeta();
  };

  const deleteCategory = async (id: number) => {
    await apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE' });
    await loadData();
    await refreshMeta();
  };

  const createLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/locations', {
      method: 'POST',
      body: JSON.stringify({
        city: locCity,
        somaliName: locSomali,
        region: locRegion,
        districts: locDistricts
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    setLocCity('');
    setLocSomali('');
    setLocRegion('');
    setLocDistricts('');
    await loadData();
    await refreshMeta();
  };

  const toggleLocation = async (l: LocationItem) => {
    await apiRequest(`/api/admin/locations/${l.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !l.isActive }),
    });
    await loadData();
    await refreshMeta();
  };

  const updateInquiryStatus = async (id: number, status: string) => {
    await apiRequest(`/api/admin/inquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadData();
    onChanged();
  };

  const deleteInquiry = async (id: number) => {
    await apiRequest(`/api/admin/inquiries/${id}`, { method: 'DELETE' });
    await loadData();
    onChanged();
  };

  if (section === 'agents') {
    return (
      <div className="space-y-6">
        <form
          onSubmit={createAgent}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-bold text-[#102A43]">Agent Management</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={agName}
              onChange={(e) => setAgName(e.target.value)}
              placeholder="Agent Name"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={agTitle}
              onChange={(e) => setAgTitle(e.target.value)}
              placeholder="Title"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={agCity}
              onChange={(e) => setAgCity(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {publicLocations.map((l) => (
                <option key={l.id} value={l.city}>
                  {l.city}
                </option>
              ))}
            </select>
            <input
              type="tel"
              required
              value={agPhone}
              onChange={(e) => setAgPhone(e.target.value)}
              placeholder="Phone (+252 ...)"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="email"
              value={agEmail}
              onChange={(e) => setAgEmail(e.target.value)}
              placeholder="Email"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <ImageUploader label="Upload Agent Photo" onUploaded={setAgPhoto} />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer"
            style={{ backgroundColor: branding.primaryColor || '#102A43' }}
          >
            <Plus className="h-4 w-4" />
            <span>Add Agent</span>
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Agent</th>
                <th className="py-3 px-4 font-semibold">City</th>
                <th className="py-3 px-4 font-semibold">Contact</th>
                <th className="py-3 px-4 font-semibold text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-500">
                    Loading...
                  </td>
                </tr>
              ) : (
                agents.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#102A43]">{a.name}</div>
                      <div className="text-xs text-slate-500">{a.title}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{a.city}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                      <div>{a.phone}</div>
                      <div>{a.email}</div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void deleteAgent(a.id)}
                        className="p-1.5 text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'customers') {
    return (
      <div className="space-y-6">
        <form
          onSubmit={createCustomer}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-bold text-[#102A43]">Customer Management</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={cuName}
              onChange={(e) => setCuName(e.target.value)}
              placeholder="Customer Full Name"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="tel"
              required
              value={cuPhone}
              onChange={(e) => setCuPhone(e.target.value)}
              placeholder="Phone (+252 ...)"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="email"
              value={cuEmail}
              onChange={(e) => setCuEmail(e.target.value)}
              placeholder="Email"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={cuCity}
              onChange={(e) => setCuCity(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {publicLocations.map((l) => (
                <option key={l.id} value={l.city}>
                  {l.city}
                </option>
              ))}
            </select>
            <select
              value={cuInterest}
              onChange={(e) => setCuInterest(e.target.value as 'Buy' | 'Rent' | 'Sell' | 'Invest')}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Buy">Buy</option>
              <option value="Rent">Rent</option>
              <option value="Sell">Sell</option>
              <option value="Invest">Invest</option>
            </select>
            <input
              type="number"
              min="0"
              value={cuBudget}
              onChange={(e) => setCuBudget(e.target.value)}
              placeholder="Budget (USD)"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
          <input
            type="text"
            value={cuNotes}
            onChange={(e) => setCuNotes(e.target.value)}
            placeholder="Client requirements / notes..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer"
            style={{ backgroundColor: branding.primaryColor || '#102A43' }}
          >
            <Plus className="h-4 w-4" />
            <span>Add Customer</span>
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">City & Interest</th>
                <th className="py-3 px-4 font-semibold text-right">Budget</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#102A43]">{c.name}</div>
                    <div className="text-xs text-slate-500 tabular-nums">{c.phone}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700">
                    <div>
                      {c.city} · {c.interestType}
                    </div>
                    <div className="text-slate-500 line-clamp-1">{c.notes}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-semibold tabular-nums">
                    ${c.budgetUsd.toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={c.status}
                      onChange={(e) => void updateCustomerStatus(c.id, e.target.value)}
                      className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                    >
                      <option value="Lead">Lead</option>
                      <option value="Active">Active</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => void deleteCustomer(c.id)}
                      className="p-1.5 text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'categories') {
    return (
      <div className="space-y-6">
        <form
          onSubmit={createCategory}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-bold text-[#102A43]">Property Categories</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category Name (English)"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={catSomali}
              onChange={(e) => setCatSomali(e.target.value)}
              placeholder="Somali Label"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Description"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer"
            style={{ backgroundColor: branding.primaryColor || '#102A43' }}
          >
            <Plus className="h-4 w-4" />
            <span>Add Category</span>
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Somali Label</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4 font-semibold text-[#102A43]">{c.name}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{c.somaliName}</td>
                  <td className="py-3 px-4 text-xs">
                    <button
                      type="button"
                      onClick={() => void toggleCategory(c)}
                      className={`font-semibold cursor-pointer ${
                        c.isActive ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {c.isActive ? 'Active' : 'Hidden'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => void deleteCategory(c.id)}
                      className="p-1.5 text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'locations') {
    return (
      <div className="space-y-6">
        <form
          onSubmit={createLocation}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-bold text-[#102A43]">
            Somalia Cities & Districts
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={locCity}
              onChange={(e) => setLocCity(e.target.value)}
              placeholder="City Name"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={locSomali}
              onChange={(e) => setLocSomali(e.target.value)}
              placeholder="Somali Name"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={locRegion}
              onChange={(e) => setLocRegion(e.target.value)}
              placeholder="Region"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={locDistricts}
              onChange={(e) => setLocDistricts(e.target.value)}
              placeholder="Districts (comma separated)"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer"
            style={{ backgroundColor: branding.primaryColor || '#102A43' }}
          >
            <Plus className="h-4 w-4" />
            <span>Add Location</span>
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">City</th>
                <th className="py-3 px-4 font-semibold">Region</th>
                <th className="py-3 px-4 font-semibold">Districts</th>
                <th className="py-3 px-4 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {locations.map((l) => (
                <tr key={l.id}>
                  <td className="py-3 px-4 font-semibold text-[#102A43]">
                    {l.city} ({l.somaliName})
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">{l.region}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{l.districts.join(', ')}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => void toggleLocation(l)}
                      className={`text-xs font-semibold cursor-pointer ${
                        l.isActive ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {l.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
      <h2 className="font-display text-xl font-bold text-[#102A43]">Property Inquiries</h2>
      {inquiries.length === 0 ? (
        <p className="text-sm text-slate-500">No inquiries recorded yet.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {inquiries.map((inq) => (
            <div key={inq.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="font-semibold text-sm text-[#102A43]">
                  {inq.senderName} · <span className="font-mono text-xs">{inq.senderPhone}</span>
                </div>
                <div className="text-xs text-slate-500">
                  Property: {inq.propertyTitle} {inq.propertyCode ? `(${inq.propertyCode})` : ''}
                </div>
                <p className="text-sm text-slate-700">{inq.message}</p>
                <div className="text-xs text-slate-400 tabular-nums">{inq.createdAt}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={inq.status}
                  onChange={(e) => void updateInquiryStatus(inq.id, e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="New">New</option>
                  <option value="Contacted">Contacted</option>
                  <option value="Closed">Closed</option>
                </select>
                <button
                  type="button"
                  onClick={() => void deleteInquiry(inq.id)}
                  className="p-1.5 text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
