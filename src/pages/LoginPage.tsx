import { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { LoginForm } from '../components/LoginForm';

export function LoginPage() {
  const { route, user, navigate } = useApp();
  const isAdminMode = route.includes('mode=admin');

  useEffect(() => {
    if (user && !user.mustChangePassword) {
      navigate(user.role === 'ADMIN' ? '/admin' : '/dashboard');
    }
  }, [user, navigate]);

  return (
    <div className="min-h-[75vh] bg-slate-50 py-14 px-4 flex items-center justify-center">
      <LoginForm initialMode={isAdminMode ? 'admin' : 'user'} />
    </div>
  );
}
