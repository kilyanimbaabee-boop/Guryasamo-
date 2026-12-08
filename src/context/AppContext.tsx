import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setMemoryToken } from '../lib/api';
import { TRANSLATIONS, type Lang } from '../lib/i18n';
import type {
  AgentItem,
  AuthUser,
  BrandingSettings,
  CategoryItem,
  GeneralSettings,
  HomepageSettings,
  LocationItem,
} from '../types';

interface AppContextValue {
  route: string;
  navigate: (to: string) => void;
  user: AuthUser | null;
  authLoading: boolean;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
  login: (username: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    username: string;
    password: string;
    fullName: string;
    email: string;
    phone: string;
    city: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  branding: BrandingSettings;
  homepage: HomepageSettings;
  general: GeneralSettings;
  refreshSettings: () => Promise<void>;
  categories: CategoryItem[];
  locations: LocationItem[];
  agents: AgentItem[];
  refreshMeta: () => Promise<void>;
  savedIds: Set<number>;
  toggleSaved: (propertyId: number) => Promise<void>;
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
}

const DEFAULT_BRANDING: BrandingSettings = {
  systemName: 'GURYASAMO',
  tagline: 'Find Your Dream Property.',
  logoUrl: '',
  faviconUrl: '',
  primaryColor: '#102A43',
  secondaryColor: '#D4AF37',
  backgroundColor: '#FFFFFF',
  footerText: '© 2026 GURYASAMO Real Estate Somalia. All rights reserved.',
};

const DEFAULT_HOMEPAGE: HomepageSettings = {
  headline: 'Discover Verified Real Estate Across Somalia',
  subtitle:
    'Buy, sell, or rent villas, apartments, commercial towers, and coastal land across Mogadishu, Hargeisa, Garowe, Bosaso, and four key Somali cities.',
  buttonText: 'Browse All Properties',
  buttonDestination: '/properties',
  heroImages: [],
};

const DEFAULT_GENERAL: GeneralSettings = {
  currency: 'USD',
  defaultLanguage: 'so',
  contactPhone: '+252 61 540 8899',
  whatsappNumber: '+252615408899',
  email: 'info@guryasamo.so',
  officeAddress: 'Maka Al Mukarama Road, KM4, Mogadishu, Somalia',
  facebookUrl: '',
  instagramUrl: '',
  xUrl: '',
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(
    () => window.location.pathname + window.location.search
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [branding, setBranding] = useState<BrandingSettings>(DEFAULT_BRANDING);
  const [homepage, setHomepage] = useState<HomepageSettings>(DEFAULT_HOMEPAGE);
  const [general, setGeneral] = useState<GeneralSettings>(DEFAULT_GENERAL);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [agents, setAgents] = useState<AgentItem[]>([]);
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [lang, setLang] = useState<Lang>('so');

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', to);
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  // Apply centralized branding variables, title, and favicon dynamically
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--brand-primary', branding.primaryColor || '#102A43');
    root.style.setProperty('--brand-secondary', branding.secondaryColor || '#D4AF37');
    root.style.setProperty('--brand-bg', branding.backgroundColor || '#FFFFFF');
    document.title = `${branding.systemName || 'GURYASAMO'} — ${branding.tagline || 'Find Your Dream Property.'}`;

    if (branding.faviconUrl) {
      let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = branding.faviconUrl;
    }
  }, [branding]);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await apiRequest<{
        branding: BrandingSettings;
        homepage: HomepageSettings;
        general: GeneralSettings;
      }>('/api/public/settings');
      if (res.branding) setBranding({ ...DEFAULT_BRANDING, ...res.branding });
      if (res.homepage) setHomepage({ ...DEFAULT_HOMEPAGE, ...res.homepage });
      if (res.general) {
        setGeneral({ ...DEFAULT_GENERAL, ...res.general });
        if (res.general.defaultLanguage === 'en' || res.general.defaultLanguage === 'so') {
          setLang(res.general.defaultLanguage);
        }
      }
    } catch {
      // keep defaults if transient failure
    }
  }, []);

  const refreshMeta = useCallback(async () => {
    try {
      const res = await apiRequest<{
        categories: CategoryItem[];
        locations: LocationItem[];
        agents: AgentItem[];
      }>('/api/public/meta');
      setCategories(res.categories || []);
      setLocations(res.locations || []);
      setAgents(res.agents || []);
    } catch {
      // ignore
    }
  }, []);

  const loadSavedIds = useCallback(async (activeUser: AuthUser | null) => {
    if (!activeUser || activeUser.mustChangePassword) {
      setSavedIds(new Set());
      return;
    }
    try {
      const res = await apiRequest<{ items: Array<{ id: number }> }>('/api/user/saved');
      setSavedIds(new Set(res.items.map((i) => i.id)));
    } catch {
      setSavedIds(new Set());
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await apiRequest<{ user: AuthUser | null }>('/api/auth/me');
      setUser(res.user);
      await loadSavedIds(res.user);
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [loadSavedIds]);

  useEffect(() => {
    void refreshSettings();
    void refreshMeta();
    void refreshAuth();
  }, [refreshSettings, refreshMeta, refreshAuth]);

  const login = useCallback(
    async (username: string, password: string) => {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      setMemoryToken(res.token);
      setUser(res.user);
      await loadSavedIds(res.user);
      return res.user;
    },
    [loadSavedIds]
  );

  const register = useCallback(
    async (payload: {
      username: string;
      password: string;
      fullName: string;
      email: string;
      phone: string;
      city: string;
    }) => {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setMemoryToken(res.token);
      setUser(res.user);
      await loadSavedIds(res.user);
      return res.user;
    },
    [loadSavedIds]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      setMemoryToken(null);
      setUser(null);
      setSavedIds(new Set());
      navigate('/');
    }
  }, [navigate]);

  const toggleSaved = useCallback(
    async (propertyId: number) => {
      if (!user) {
        navigate('/login');
        return;
      }
      if (user.mustChangePassword) {
        navigate('/login');
        return;
      }
      const isSaved = savedIds.has(propertyId);
      if (isSaved) {
        await apiRequest(`/api/user/saved/${propertyId}`, { method: 'DELETE' });
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(propertyId);
          return next;
        });
      } else {
        await apiRequest(`/api/user/saved/${propertyId}`, { method: 'POST' });
        setSavedIds((prev) => new Set(prev).add(propertyId));
      }
    },
    [user, savedIds, navigate]
  );

  const t = useCallback(
    (key: string) => {
      return TRANSLATIONS[lang][key] || TRANSLATIONS.en[key] || key;
    },
    [lang]
  );

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        user,
        authLoading,
        setUser,
        login,
        register,
        logout,
        refreshAuth,
        branding,
        homepage,
        general,
        refreshSettings,
        categories,
        locations,
        agents,
        refreshMeta,
        savedIds,
        toggleSaved,
        lang,
        setLang,
        t,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
