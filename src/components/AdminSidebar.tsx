import {
  BarChart3,
  Briefcase,
  Building2,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Palette,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark } from './BrandMark';

export type AdminSection =
  | 'overview'
  | 'properties'
  | 'users'
  | 'agents'
  | 'customers'
  | 'categories'
  | 'locations'
  | 'inquiries'
  | 'website'
  | 'logo'
  | 'homepage'
  | 'security'
  | 'reports';

interface AdminSidebarProps {
  activeSection: AdminSection;
  onSelect: (section: AdminSection) => void;
}

export function AdminSidebar({ activeSection, onSelect }: AdminSidebarProps) {
  const { user, branding, logout } = useApp();

  const navItems: Array<{
    id: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: '1. Overview', icon: LayoutDashboard },
    { id: 'properties', label: '2. Property Management', icon: Building2 },
    { id: 'users', label: '3. User & Admin Accounts', icon: Users },
    { id: 'agents', label: '4. Agent Management', icon: Briefcase },
    { id: 'customers', label: '5. Customer Management', icon: UserCheck },
    { id: 'categories', label: '6. Property Categories', icon: FolderKanban },
    { id: 'locations', label: '7. Locations', icon: MapPin },
    { id: 'inquiries', label: '8. Property Inquiries', icon: MessageSquare },
    { id: 'website', label: '9. Website Settings', icon: Globe },
    { id: 'logo', label: '10. Logo & Brand Settings', icon: Palette },
    { id: 'homepage', label: '11. Homepage Settings', icon: ImageIcon },
    { id: 'security', label: '12. Account Security', icon: Lock },
    { id: 'reports', label: '13. Reports & Analytics', icon: BarChart3 },
  ];

  return (
    <aside className="w-full lg:w-[270px] shrink-0 bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4">
      <div className="space-y-4">
        <div className="px-2 pt-1 pb-3 border-b border-slate-100 space-y-1.5">
          <BrandMark size="sm" />
          <div className="text-xs font-medium text-slate-600 truncate">
            Admin: {user?.username}
          </div>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors text-left cursor-pointer ${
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

      <div className="pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>14. Logout</span>
        </button>
      </div>
    </aside>
  );
}
