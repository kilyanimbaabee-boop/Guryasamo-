import React, { useEffect } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LoginForm } from './LoginForm';

interface ProtectedRouteProps {
  requireAdmin?: boolean;
  children: React.ReactNode;
}

export function ProtectedRoute({ requireAdmin = false, children }: ProtectedRouteProps) {
  const { user, authLoading, navigate, branding } = useApp();

  useEffect(() => {
    if (!authLoading && user && !user.mustChangePassword && requireAdmin && user.role !== 'ADMIN') {
      const timer = setTimeout(() => {
        navigate('/dashboard');
      }, 2200);
      return () => clearTimeout(timer);
    }
  }, [authLoading, user, requireAdmin, navigate]);

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-sm font-medium text-slate-500">Verifying session...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[70vh] bg-slate-50 py-14 px-4">
        <LoginForm initialMode={requireAdmin ? 'admin' : 'user'} />
      </div>
    );
  }

  if (user.mustChangePassword) {
    return (
      <div className="min-h-[70vh] bg-slate-50 py-14 px-4">
        <LoginForm />
      </div>
    );
  }

  if (requireAdmin && user.role !== 'ADMIN') {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white border border-rose-200 rounded-xl p-8 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-full bg-rose-50 flex items-center justify-center text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#102A43]">Access Denied</h1>
          <p className="text-sm text-slate-600">
            This administrator area is restricted. Standard accounts do not have permission to view
            or modify system settings. Redirecting you to your User Dashboard.
          </p>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer"
            style={{ backgroundColor: branding.primaryColor || '#102A43' }}
          >
            Go to User Dashboard
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
