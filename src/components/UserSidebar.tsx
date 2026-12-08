import {
  Building2,
  Heart,
  Home,
  LogOut,
  MessageSquare,
  Phone,
  PlusSquare,
  Search,
  Settings,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark } from './BrandMark';

export type UserTab =
  | 'overview'
  | 'search'
  | 'saved'
  | 'submissions'
  | 'inquiries'
  | 'contact'
  | 'settings';

interface UserSidebarProps {
  activeTab: UserTab;
  onSelect: (tab: UserTab) => void;
}

export function UserSidebar({ activeTab, onSelect }: UserSidebarProps) {
  const { user, branding, logout, navigate } = useApp();

  const items: Array<{ id: UserTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview & Profile', icon: Home },
    { id: 'search', label: 'Available Properties', icon: Search },
    { id: 'saved', label: 'Saved Properties', icon: Heart },
    { id: 'submissions', label: 'My Listings', icon: PlusSquare },
    { id: 'inquiries', label: 'Property Inquiries', icon: MessageSquare },
    { id: 'contact', label: 'Contact Information', icon: Phone },
    { id: 'settings', label: 'Account Settings', icon: Settings },
  ];

  return (
    <aside className="w-full lg:w-64 shrink-0 bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-6">
      <div className="space-y-5">
        <div className="px-2 pt-1 pb-3 border-b border-slate-100 space-y-2">
          <BrandMark size="sm" />
          <div className="text-xs text-slate-500 truncate">
            {user?.fullName || user?.username} ({user?.role})
          </div>
        </div>

        <nav className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-slate-700 hover:bg-slate-50'
                }`}
                style={active ? { backgroundColor: branding.primaryColor || '#102A43' } : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-100 space-y-1.5">
        <button
          type="button"
          onClick={() => navigate('/properties')}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 rounded-lg cursor-pointer"
        >
          <Building2 className="h-4 w-4" />
          <span>Public Marketplace</span>
        </button>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
