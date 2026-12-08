import { useCallback, useEffect, useState } from 'react';
import { Edit3, KeyRound, Plus, Search, ShieldCheck, Trash2, UserCheck, UserX } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import type { AuthUser, UserRole } from '../../types';

interface AdminUsersPanelProps {
  onChanged: () => void;
}

export function AdminUsersPanel({ onChanged }: AdminUsersPanelProps) {
  const { user: currentUser, locations, branding } = useApp();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newTempPassword, setNewTempPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('USER');
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newCity, setNewCity] = useState('Mogadishu');

  // Edit / Reset modal state
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCity, setEditCity] = useState('Mogadishu');
  const [editRole, setEditRole] = useState<UserRole>('USER');
  const [resetTempPass, setResetTempPass] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (roleFilter) params.set('role', roleFilter);
    if (statusFilter) params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());
    try {
      const res = await apiRequest<{ users: AuthUser[] }>(`/api/admin/users?${params.toString()}`);
      setUsers(res.users || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load accounts.');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, statusFilter, search]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          username: newUsername,
          temporaryPassword: newTempPassword,
          role: newRole,
          fullName: newFullName,
          email: newEmail,
          phone: newPhone,
          city: newCity,
        }),
      });
      setNotice(
        `Created ${newRole} account "${newUsername}". They will be required to change their temporary password on first login.`
      );
      setShowCreate(false);
      setNewUsername('');
      setNewTempPassword('');
      setNewFullName('');
      setNewEmail('');
      setNewPhone('');
      await loadUsers();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create account.');
    }
  };

  const openEdit = (u: AuthUser) => {
    setEditingUser(u);
    setEditFullName(u.fullName);
    setEditEmail(u.email);
    setEditPhone(u.phone);
    setEditCity(u.city || 'Mogadishu');
    setEditRole(u.role);
    setResetTempPass('');
    setError('');
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/admin/users/${editingUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: editFullName,
          email: editEmail,
          phone: editPhone,
          city: editCity,
          role: editRole,
          ...(resetTempPass ? { newTemporaryPassword: resetTempPass } : {}),
        }),
      });
      setNotice(`Updated account "${editingUser.username}".`);
      setEditingUser(null);
      await loadUsers();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update account.');
    }
  };

  const handleToggleActive = async (u: AuthUser) => {
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      await loadUsers();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change account status.');
    }
  };

  const handleDelete = async (u: AuthUser) => {
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/admin/users/${u.id}`, { method: 'DELETE' });
      setNotice(`Deleted account "${u.username}".`);
      await loadUsers();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete account.');
    }
  };

  const activeAdminCount = users.filter((u) => u.role === 'ADMIN' && u.isActive).length;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#102A43]">
            User & Multi-Admin Account Management
          </h2>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            Active Administrators: {activeAdminCount} (minimum 2 active admins enforced). Every
            newly created account must replace its temporary password on first login.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowCreate((prev) => !prev);
            setError('');
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-lg shrink-0 cursor-pointer"
          style={{ backgroundColor: branding.primaryColor || '#102A43' }}
        >
          <Plus className="h-4 w-4" />
          <span>Create Account</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {/* Create User / Admin Form */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-300 rounded-xl p-6 space-y-4"
        >
          <h3 className="font-display font-bold text-lg text-[#102A43]">
            Create New User or Administrator
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="Username (e.g. ahmed_admin)"
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newTempPassword}
              onChange={(e) => setNewTempPassword(e.target.value)}
              placeholder="Temporary Password (min 8 chars)"
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as UserRole)}
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white font-semibold"
            >
              <option value="USER">Role: USER</option>
              <option value="AGENT">Role: AGENT</option>
              <option value="ADMIN">Role: ADMIN</option>
            </select>
            <input
              type="text"
              required
              value={newFullName}
              onChange={(e) => setNewFullName(e.target.value)}
              placeholder="Full Name"
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Email Address"
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="Phone (+252 ...)"
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {locations.map((l) => (
                <option key={l.id} value={l.city}>
                  {l.city}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-3">
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer"
              style={{ backgroundColor: branding.primaryColor || '#102A43' }}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 text-sm border border-slate-300 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Edit / Reset Password Form */}
      {editingUser && (
        <form
          onSubmit={handleUpdate}
          className="bg-slate-50 border border-slate-300 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#102A43]">
              Edit Account: {editingUser.username}
            </h3>
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="text-xs font-semibold text-slate-600 cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              type="text"
              value={editFullName}
              onChange={(e) => setEditFullName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
            <input
              type="email"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              placeholder="Email"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
            <input
              type="tel"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              placeholder="Phone"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
            <select
              value={editCity}
              onChange={(e) => setEditCity(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            >
              {locations.map((l) => (
                <option key={l.id} value={l.city}>
                  {l.city}
                </option>
              ))}
            </select>
            <select
              value={editRole}
              onChange={(e) => setEditRole(e.target.value as UserRole)}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            >
              <option value="USER">USER</option>
              <option value="AGENT">AGENT</option>
              <option value="ADMIN">ADMIN</option>
            </select>
            <input
              type="password"
              minLength={8}
              value={resetTempPass}
              onChange={(e) => setResetTempPass(e.target.value)}
              placeholder="Reset Temporary Password (optional)"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer"
            style={{ backgroundColor: branding.primaryColor || '#102A43' }}
          >
            <KeyRound className="h-4 w-4" />
            <span>Save Account Updates</span>
          </button>
        </form>
      )}

      {/* Search & Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search username, name, email..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Roles</option>
          <option value="ADMIN">Administrators (ADMIN)</option>
          <option value="USER">Standard Users (USER)</option>
          <option value="AGENT">Agents (AGENT)</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Account Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Deactivated</option>
        </select>
      </div>

      {/* Accounts Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Username & Name</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">City & Contact</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Loading accounts...
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#102A43] flex items-center gap-1.5">
                        <span>{u.username}</span>
                        {u.role === 'ADMIN' && <ShieldCheck className="h-4 w-4 text-amber-600" />}
                      </div>
                      <div className="text-xs text-slate-500">{u.fullName}</div>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-slate-700">{u.role}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <div>{u.city}</div>
                      <div className="tabular-nums">{u.phone || u.email}</div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className={u.isActive ? 'text-emerald-700 font-medium' : 'text-rose-700 font-medium'}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </div>
                      {u.mustChangePassword && (
                        <div className="text-amber-700">Temp Password Pending</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          title="Edit / Reset Password"
                          className="p-1.5 text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        {currentUser?.id !== u.id && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleToggleActive(u)}
                              title={u.isActive ? 'Deactivate' : 'Activate'}
                              className="p-1.5 text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                            >
                              {u.isActive ? (
                                <UserX className="h-4 w-4 text-amber-700" />
                              ) : (
                                <UserCheck className="h-4 w-4 text-emerald-700" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(u)}
                              title="Delete account"
                              className="p-1.5 text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
