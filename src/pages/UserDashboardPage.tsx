import { useCallback, useEffect, useState } from 'react';
import { Mail, MapPin, MessageCircle, Phone, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { InquiryItem, Property } from '../types';
import { UserSidebar, type UserTab } from '../components/UserSidebar';
import { PropertyCard } from '../components/PropertyCard';
import { ImageUploader } from '../components/ImageUploader';

export function UserDashboardPage() {
  const { user, setUser, branding, general, locations, categories, refreshAuth } = useApp();
  const [activeTab, setActiveTab] = useState<UserTab>('overview');

  const [savedProps, setSavedProps] = useState<Property[]>([]);
  const [myInquiries, setMyInquiries] = useState<InquiryItem[]>([]);
  const [myListings, setMyListings] = useState<Property[]>([]);
  const [availableProps, setAvailableProps] = useState<Property[]>([]);
  const [searchCity, setSearchCity] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [loading, setLoading] = useState(true);

  // Profile form state
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [whatsapp, setWhatsapp] = useState(user?.whatsapp || '');
  const [city, setCity] = useState(user?.city || 'Mogadishu');
  const [profileMsg, setProfileMsg] = useState('');

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  // New property submission state
  const [propTitle, setPropTitle] = useState('');
  const [propCategory, setPropCategory] = useState('Houses');
  const [propType, setPropType] = useState<'Sale' | 'Rent'>('Sale');
  const [propPrice, setPropPrice] = useState('');
  const [propCity, setPropCity] = useState('Mogadishu');
  const [propDistrict, setPropDistrict] = useState('Hodan');
  const [propArea, setPropArea] = useState('');
  const [propBeds, setPropBeds] = useState('3');
  const [propBaths, setPropBaths] = useState('2');
  const [propDesc, setPropDesc] = useState('');
  const [propImages, setPropImages] = useState<string[]>([
    '/src/assets/images/hero_hargeisa_residence_1796729455727.jpg',
  ]);
  const [submitNotice, setSubmitNotice] = useState('');

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [savedRes, inqRes, myPropRes, availRes] = await Promise.all([
        apiRequest<{ items: Property[] }>('/api/user/saved'),
        apiRequest<{ items: InquiryItem[] }>('/api/user/inquiries'),
        apiRequest<{ items: Property[] }>('/api/user/properties'),
        apiRequest<{ items: Property[] }>('/api/public/properties?limit=8'),
      ]);
      setSavedProps(savedRes.items || []);
      setMyInquiries(inqRes.items || []);
      setMyListings(myPropRes.items || []);
      setAvailableProps(availRes.items || []);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  const handleSearchAvailable = async (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchCity) params.set('city', searchCity);
    if (searchKeyword.trim()) params.set('search', searchKeyword.trim());
    params.set('limit', '12');
    const res = await apiRequest<{ items: Property[] }>(
      `/api/public/properties?${params.toString()}`
    );
    setAvailableProps(res.items || []);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    const res = await apiRequest<{ user: typeof user }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ fullName, email, phone, whatsapp, city }),
    });
    if (res.user) setUser(res.user);
    setProfileMsg('Profile updated successfully.');
    await refreshAuth();
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    if (newPassword.length < 8) {
      setPwErr('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwErr('Passwords do not match.');
      return;
    }
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPwMsg('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : 'Failed to update password.');
    }
  };

  const handleCreateSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitNotice('');
    await apiRequest('/api/user/properties', {
      method: 'POST',
      body: JSON.stringify({
        title: propTitle,
        category: propCategory,
        listingType: propType,
        price: Number(propPrice),
        city: propCity,
        district: propDistrict,
        areaSqm: Number(propArea) || 180,
        bedrooms: Number(propBeds) || 0,
        bathrooms: Number(propBaths) || 0,
        description: propDesc,
        images: propImages,
      }),
    });
    setPropTitle('');
    setPropPrice('');
    setPropDesc('');
    setSubmitNotice('Listing submitted and queued for Administrator approval.');
    await loadDashboardData();
  };

  const handleDeleteSubmission = async (id: number) => {
    await apiRequest(`/api/user/properties/${id}`, { method: 'DELETE' });
    await loadDashboardData();
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        <UserSidebar activeTab={activeTab} onSelect={setActiveTab} />

        <main className="flex-1 min-w-0 w-full space-y-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
                <h1 className="font-display text-2xl font-bold text-[#102A43]">
                  Welcome back, {user?.fullName || user?.username}
                </h1>
                <p className="text-sm text-slate-600">
                  Manage your saved properties, inquiries, submitted listings, and account profile
                  in {branding.systemName}.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Saved Properties</div>
                  <div className="font-display text-2xl font-bold text-[#102A43] mt-1 tabular-nums">
                    {savedProps.length}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Submitted Inquiries</div>
                  <div className="font-display text-2xl font-bold text-[#102A43] mt-1 tabular-nums">
                    {myInquiries.length}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">My Property Submissions</div>
                  <div className="font-display text-2xl font-bold text-[#102A43] mt-1 tabular-nums">
                    {myListings.length}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#102A43]">Account Profile</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-xs text-slate-500 block">Username</span>
                    <span className="font-semibold text-[#102A43]">{user?.username}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Role</span>
                    <span className="font-semibold text-[#102A43]">{user?.role}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">City</span>
                    <span className="text-slate-800">{user?.city || 'Not specified'}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Phone</span>
                    <span className="text-slate-800 tabular-nums">{user?.phone || 'Not specified'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'search' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#102A43]">
                  Search Available Properties
                </h2>
                <form onSubmit={handleSearchAvailable} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    placeholder="District or keyword..."
                    className="sm:col-span-2 px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <select
                    value={searchCity}
                    onChange={(e) => setSearchCity(e.target.value)}
                    className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">All Cities</option>
                    {locations.map((l) => (
                      <option key={l.id} value={l.city}>
                        {l.city} ({l.availableCount ?? 50})
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer"
                    style={{ backgroundColor: branding.primaryColor || '#102A43' }}
                  >
                    <Search className="h-4 w-4" />
                    <span>Search</span>
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {availableProps.map((prop) => (
                  <PropertyCard key={prop.id} property={prop} />
                ))}
              </div>
            </div>
          )}

          {activeTab === 'saved' && (
            <div className="space-y-5">
              <h2 className="font-display text-xl font-bold text-[#102A43]">Saved Properties</h2>
              {loading ? (
                <div className="text-sm text-slate-500">Loading saved properties...</div>
              ) : savedProps.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
                  You have not saved any properties yet. Tap the heart button on any property card
                  to bookmark it here.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {savedProps.map((prop) => (
                    <PropertyCard key={prop.id} property={prop} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'submissions' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#102A43]">
                  Submit a Property Listing
                </h2>
                <p className="text-xs text-slate-600">
                  New submissions are reviewed by an Administrator before appearing in public
                  listings.
                </p>
                {submitNotice && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
                    {submitNotice}
                  </div>
                )}
                <form onSubmit={handleCreateSubmission} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      required
                      value={propTitle}
                      onChange={(e) => setPropTitle(e.target.value)}
                      placeholder="Property Title"
                      className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <select
                      value={propCategory}
                      onChange={(e) => setPropCategory(e.target.value)}
                      className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={propType}
                      onChange={(e) => setPropType(e.target.value as 'Sale' | 'Rent')}
                      className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Sale">For Sale</option>
                      <option value="Rent">For Rent</option>
                    </select>
                    <input
                      type="number"
                      required
                      min="1"
                      value={propPrice}
                      onChange={(e) => setPropPrice(e.target.value)}
                      placeholder="Price (USD)"
                      className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                    <select
                      value={propCity}
                      onChange={(e) => {
                        setPropCity(e.target.value);
                        const match = locations.find((l) => l.city === e.target.value);
                        if (match?.districts[0]) setPropDistrict(match.districts[0]);
                      }}
                      className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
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
                      value={propDistrict}
                      onChange={(e) => setPropDistrict(e.target.value)}
                      placeholder="District (e.g. Hodan)"
                      className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      type="number"
                      min="0"
                      value={propArea}
                      onChange={(e) => setPropArea(e.target.value)}
                      placeholder="Area (m²)"
                      className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min="0"
                        value={propBeds}
                        onChange={(e) => setPropBeds(e.target.value)}
                        placeholder="Beds"
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                      />
                      <input
                        type="number"
                        min="0"
                        value={propBaths}
                        onChange={(e) => setPropBaths(e.target.value)}
                        placeholder="Baths"
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    value={propDesc}
                    onChange={(e) => setPropDesc(e.target.value)}
                    placeholder="Property description..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <ImageUploader
                      label="Upload Photo"
                      onUploaded={(url) => setPropImages((prev) => [url, ...prev])}
                    />
                    <span className="text-xs text-slate-500">
                      {propImages.length} image(s) attached
                    </span>
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer"
                    style={{ backgroundColor: branding.primaryColor || '#102A43' }}
                  >
                    Submit for Approval
                  </button>
                </form>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h3 className="font-display text-lg font-bold text-[#102A43]">
                  My Submitted Listings
                </h3>
                {myListings.length === 0 ? (
                  <p className="text-sm text-slate-500">No properties submitted yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {myListings.map((p) => (
                      <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                        <div>
                          <div className="font-semibold text-sm text-[#102A43]">{p.title}</div>
                          <div className="text-xs text-slate-500 tabular-nums">
                            {p.city} · ${p.price.toLocaleString()} · Status: {p.status}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteSubmission(p.id)}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                          aria-label="Delete listing"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'inquiries' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#102A43]">My Inquiries</h2>
              {myInquiries.length === 0 ? (
                <p className="text-sm text-slate-600">You have not sent any inquiries yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myInquiries.map((inq) => (
                    <div key={inq.id} className="py-4 space-y-1">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold text-sm text-[#102A43]">
                          {inq.propertyTitle}
                        </span>
                        <span className="text-xs font-medium text-slate-600">
                          Status: {inq.status}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600">{inq.message}</p>
                      <div className="text-xs text-slate-400 tabular-nums">{inq.createdAt}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'contact' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#102A43]">
                {branding.systemName} Support & Contact Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 flex items-start gap-3">
                  <Phone className="h-5 w-5 text-[#102A43]" />
                  <div>
                    <div className="font-semibold">Phone</div>
                    <div className="text-slate-600 tabular-nums">{general.contactPhone}</div>
                  </div>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 flex items-start gap-3">
                  <MessageCircle className="h-5 w-5 text-emerald-700" />
                  <div>
                    <div className="font-semibold">WhatsApp</div>
                    <div className="text-slate-600 tabular-nums">{general.whatsappNumber}</div>
                  </div>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 flex items-start gap-3">
                  <Mail className="h-5 w-5 text-[#102A43]" />
                  <div>
                    <div className="font-semibold">Email</div>
                    <div className="text-slate-600">{general.email}</div>
                  </div>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-[#102A43]" />
                  <div>
                    <div className="font-semibold">Office</div>
                    <div className="text-slate-600">{general.officeAddress}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleSaveProfile}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-lg font-bold text-[#102A43]">Update Profile</h2>
                {profileMsg && <p className="text-xs text-emerald-700">{profileMsg}</p>}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp</label>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {locations.map((l) => (
                      <option key={l.id} value={l.city}>
                        {l.city}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer"
                  style={{ backgroundColor: branding.primaryColor || '#102A43' }}
                >
                  Save Profile
                </button>
              </form>

              <form
                onSubmit={handleChangePassword}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-lg font-bold text-[#102A43]">Change Password</h2>
                {pwMsg && <p className="text-xs text-emerald-700">{pwMsg}</p>}
                {pwErr && <p className="text-xs text-rose-600">{pwErr}</p>}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer"
                  style={{ backgroundColor: branding.primaryColor || '#102A43' }}
                >
                  Update Password
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
