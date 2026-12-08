import { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import type { GeneralSettings } from '../../types';

interface AdminSettingsPanelProps {
  mode: 'website' | 'security';
}

interface SessionRecord {
  id: number;
  userId: number;
  username: string;
  role: string;
  userAgent: string;
  expiresAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export function AdminSettingsPanel({ mode }: AdminSettingsPanelProps) {
  const { user, setUser, general, branding, refreshSettings, refreshAuth } = useApp();

  // Website general settings state
  const [genForm, setGenForm] = useState<GeneralSettings>(general);
  const [genNotice, setGenNotice] = useState('');
  const [genSaving, setGenSaving] = useState(false);

  // Account security state
  const [adminUsername, setAdminUsername] = useState(user?.username || '');
  const [adminFullName, setAdminFullName] = useState(user?.fullName || '');
  const [adminEmail, setAdminEmail] = useState(user?.email || '');
  const [adminPhone, setAdminPhone] = useState(user?.phone || '');
  const [profileNotice, setProfileNotice] = useState('');
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwNotice, setPwNotice] = useState('');
  const [pwError, setPwError] = useState('');

  const [sessions, setSessions] = useState<SessionRecord[]>([]);

  useEffect(() => {
    setGenForm(general);
  }, [general]);

  const loadSessions = useCallback(async () => {
    if (mode !== 'security') return;
    try {
      const res = await apiRequest<{ sessions: SessionRecord[] }>('/api/admin/sessions');
      setSessions(res.sessions || []);
    } catch {
      // ignore
    }
  }, [mode]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const saveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenNotice('');
    setGenSaving(true);
    try {
      await apiRequest('/api/admin/settings/general', {
        method: 'PUT',
        body: JSON.stringify(genForm),
      });
      await refreshSettings();
      setGenNotice('Website general settings saved persistently.');
    } finally {
      setGenSaving(false);
    }
  };

  const saveAdminProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileNotice('');
    setProfileError('');
    try {
      const res = await apiRequest<{ user: typeof user }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          username: adminUsername,
          fullName: adminFullName,
          email: adminEmail,
          phone: adminPhone,
        }),
      });
      if (res.user) setUser(res.user);
      setProfileNotice('Administrator username & profile updated.');
      await refreshAuth();
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Failed to update administrator profile.');
    }
  };

  const changeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwNotice('');
    setPwError('');
    if (newPassword.length < 8) {
      setPwError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPwNotice('Administrator password updated.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Could not change password.');
    }
  };

  const revokeSession = async (id: number) => {
    await apiRequest(`/api/admin/sessions/${id}`, { method: 'DELETE' });
    await loadSessions();
  };

  if (mode === 'website') {
    return (
      <form
        onSubmit={saveGeneral}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="border-b border-slate-200 pb-4">
          <h2 className="font-display text-xl font-bold text-[#102A43]">
            Website General Settings
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Configure default language, currency, contact lines, and social profiles.
          </p>
        </div>

        {genNotice && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
            {genNotice}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Currency</label>
            <select
              value={genForm.currency}
              onChange={(e) => setGenForm((f) => ({ ...f, currency: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="USD">USD ($)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Default Language
            </label>
            <select
              value={genForm.defaultLanguage}
              onChange={(e) =>
                setGenForm((f) => ({ ...f, defaultLanguage: e.target.value as 'so' | 'en' }))
              }
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="so">Somali (Soomaali)</option>
              <option value="en">English</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contact Phone
            </label>
            <input
              type="text"
              value={genForm.contactPhone}
              onChange={(e) => setGenForm((f) => ({ ...f, contactPhone: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              WhatsApp Number
            </label>
            <input
              type="text"
              value={genForm.whatsappNumber}
              onChange={(e) => setGenForm((f) => ({ ...f, whatsappNumber: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contact Email
            </label>
            <input
              type="email"
              value={genForm.email}
              onChange={(e) => setGenForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Office Address
            </label>
            <input
              type="text"
              value={genForm.officeAddress}
              onChange={(e) => setGenForm((f) => ({ ...f, officeAddress: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Facebook URL
            </label>
            <input
              type="url"
              value={genForm.facebookUrl}
              onChange={(e) => setGenForm((f) => ({ ...f, facebookUrl: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Instagram URL
            </label>
            <input
              type="url"
              value={genForm.instagramUrl}
              onChange={(e) => setGenForm((f) => ({ ...f, instagramUrl: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={genSaving}
          className="px-6 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer"
          style={{ backgroundColor: branding.primaryColor || '#102A43' }}
        >
          {genSaving ? 'Saving...' : 'Save Website Settings'}
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={saveAdminProfile}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#102A43]">
            Administrator Username & Profile
          </h2>
          {profileNotice && <p className="text-xs text-emerald-700">{profileNotice}</p>}
          {profileError && <p className="text-xs text-rose-600">{profileError}</p>}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
            <input
              type="text"
              required
              value={adminUsername}
              onChange={(e) => setAdminUsername(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              value={adminFullName}
              onChange={(e) => setAdminFullName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
            <input
              type="tel"
              value={adminPhone}
              onChange={(e) => setAdminPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer"
            style={{ backgroundColor: branding.primaryColor || '#102A43' }}
          >
            Save Admin Profile
          </button>
        </form>

        <form
          onSubmit={changeAdminPassword}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#102A43]">
            Change Administrator Password
          </h2>
          {pwNotice && <p className="text-xs text-emerald-700">{pwNotice}</p>}
          {pwError && <p className="text-xs text-rose-600">{pwError}</p>}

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
            <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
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

      {/* Active Session Management */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#102A43]">Active Login Sessions</h3>
        <div className="divide-y divide-slate-100">
          {sessions.map((s) => (
            <div key={s.id} className="py-3 flex items-center justify-between gap-4 text-sm">
              <div className="min-w-0">
                <div className="font-semibold text-[#102A43]">
                  {s.username} ({s.role}) {s.isCurrent ? '· Current Session' : ''}
                </div>
                <div className="text-xs text-slate-500 truncate">{s.userAgent}</div>
                <div className="text-xs text-slate-400 tabular-nums">
                  Created: {s.createdAt} · Expires: {s.expiresAt}
                </div>
              </div>
              {!s.isCurrent && (
                <button
                  type="button"
                  onClick={() => void revokeSession(s.id)}
                  className="p-2 text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                  title="Revoke session"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
