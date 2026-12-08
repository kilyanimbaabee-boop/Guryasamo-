import { useState } from 'react';
import { AlertCircle, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { BrandMark } from './BrandMark';

interface LoginFormProps {
  initialMode?: 'user' | 'admin' | 'register';
}

export function LoginForm({ initialMode = 'user' }: LoginFormProps) {
  const { user, setUser, login, register, navigate, branding, locations, logout } = useApp();
  const [mode, setMode] = useState<'user' | 'admin' | 'register'>(initialMode);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Mogadishu');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Mandatory temporary password change state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') {
        const created = await register({ username, password, fullName, email, phone, city });
        if (!created.mustChangePassword) {
          navigate('/dashboard');
        }
      } else {
        const loggedIn = await login(username, password);
        if (mode === 'admin' && loggedIn.role !== 'ADMIN') {
          setError('This portal is restricted to Administrators. Redirecting to User Dashboard.');
          setTimeout(() => navigate('/dashboard'), 1200);
          return;
        }
        if (!loggedIn.mustChangePassword) {
          navigate(loggedIn.role === 'ADMIN' ? '/admin' : '/dashboard');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleMandatoryPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (newPw.length < 8) {
      setPwError('New password must be at least 8 characters long.');
      return;
    }
    if (newPw !== confirmPw) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    setPwLoading(true);
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      if (user) {
        const updated = { ...user, mustChangePassword: false };
        setUser(updated);
        navigate(updated.role === 'ADMIN' ? '/admin' : '/dashboard');
      }
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setPwLoading(false);
    }
  };

  // Mandatory first-login temporary password reset view
  if (user && user.mustChangePassword) {
    return (
      <div className="w-full max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-8">
        <div className="space-y-2 mb-6">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded">
            <KeyRound className="h-3.5 w-3.5" />
            <span>Password Update Required</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#102A43]">
            Set Your Permanent Password
          </h2>
          <p className="text-sm text-slate-600">
            Signed in as <span className="font-semibold text-[#102A43]">{user.username}</span>. For
            account security, temporary passwords must be replaced before accessing your dashboard.
          </p>
        </div>

        <form onSubmit={handleMandatoryPasswordChange} className="space-y-4">
          {pwError && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{pwError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Current Temporary Password
            </label>
            <input
              type="password"
              required
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#102A43]/20 focus:border-[#102A43]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              New Password (minimum 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#102A43]/20 focus:border-[#102A43]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#102A43]/20 focus:border-[#102A43]"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={pwLoading}
              className="flex-1 py-2.5 px-4 text-sm font-semibold text-white rounded-lg cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: branding.primaryColor || '#102A43' }}
            >
              {pwLoading ? 'Updating...' : 'Save Password & Continue'}
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-4 py-2.5 text-sm font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-8">
      <div className="mb-6 space-y-3">
        <BrandMark size="md" />
        <p className="text-sm text-slate-600">{branding.tagline}</p>
      </div>

      {/* Mode Switch Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg mb-6">
        <button
          type="button"
          onClick={() => {
            setMode('user');
            setError('');
          }}
          className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            mode === 'user' ? 'bg-white text-[#102A43] shadow-sm' : 'text-slate-600 hover:text-[#102A43]'
          }`}
        >
          User Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('admin');
            setError('');
          }}
          className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            mode === 'admin' ? 'bg-white text-[#102A43] shadow-sm' : 'text-slate-600 hover:text-[#102A43]'
          }`}
        >
          Admin Login
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError('');
          }}
          className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            mode === 'register'
              ? 'bg-white text-[#102A43] shadow-sm'
              : 'text-slate-600 hover:text-[#102A43]'
          }`}
        >
          Register
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#102A43]">
          {mode === 'admin' ? (
            <ShieldCheck className="h-4 w-4 text-amber-600" />
          ) : (
            <Lock className="h-4 w-4 text-slate-500" />
          )}
          <span>
            {mode === 'admin'
              ? 'Administrator Portal Sign In'
              : mode === 'register'
                ? 'Create Customer Account'
                : 'Sign In to User Dashboard'}
          </span>
        </div>

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Username</label>
          <input
            type="text"
            required
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={mode === 'admin' ? 'Enter admin username' : 'Enter username'}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#102A43]/20 focus:border-[#102A43]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
          <input
            type="password"
            required
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#102A43]/20 focus:border-[#102A43]"
          />
        </div>

        {mode === 'register' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Abdullahi Hassan"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#102A43]/20 focus:border-[#102A43]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phone</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+252 61 ..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#102A43]/20 focus:border-[#102A43]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#102A43]/20 focus:border-[#102A43]"
                >
                  {(locations.length > 0
                    ? locations.map((l) => l.city)
                    : ['Mogadishu', 'Hargeisa', 'Garowe', 'Galkayo', 'Bosaso', 'Kismayo', 'Baidoa', 'Beledweyne']
                  ).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.so"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#102A43]/20 focus:border-[#102A43]"
              />
            </div>
          </>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 px-4 text-sm font-semibold text-white rounded-lg transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
          style={{ backgroundColor: branding.primaryColor || '#102A43' }}
        >
          {loading
            ? 'Authenticating...'
            : mode === 'register'
              ? 'Create Account'
              : mode === 'admin'
                ? 'Sign In as Administrator'
                : 'Sign In'}
        </button>
      </form>
    </div>
  );
}
