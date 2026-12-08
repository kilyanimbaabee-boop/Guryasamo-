import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import type { AdminStats } from '../types';
import { AdminSidebar, type AdminSection } from '../components/AdminSidebar';
import { AdminOverviewPanel } from '../components/admin/AdminOverviewPanel';
import { AdminPropertiesPanel } from '../components/admin/AdminPropertiesPanel';
import { AdminUsersPanel } from '../components/admin/AdminUsersPanel';
import { AdminDirectoryPanel } from '../components/admin/AdminDirectoryPanel';
import { AdminSettingsPanel } from '../components/admin/AdminSettingsPanel';
import { BrandingEditor } from '../components/BrandingEditor';
import { HomepageImageEditor } from '../components/HomepageImageEditor';

export function AdminDashboardPage() {
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);

  const loadStats = useCallback(async () => {
    try {
      const res = await apiRequest<AdminStats>('/api/admin/stats');
      setStats(res);
    } catch {
      // handled gracefully
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        <AdminSidebar activeSection={activeSection} onSelect={setActiveSection} />

        <main className="flex-1 min-w-0 w-full">
          {(activeSection === 'overview' || activeSection === 'reports') && (
            <AdminOverviewPanel
              stats={stats}
              mode={activeSection}
              onQuickJump={(s) => setActiveSection(s)}
            />
          )}

          {activeSection === 'properties' && (
            <AdminPropertiesPanel onChanged={() => void loadStats()} />
          )}

          {activeSection === 'users' && (
            <AdminUsersPanel onChanged={() => void loadStats()} />
          )}

          {(activeSection === 'agents' ||
            activeSection === 'customers' ||
            activeSection === 'categories' ||
            activeSection === 'locations' ||
            activeSection === 'inquiries') && (
            <AdminDirectoryPanel
              section={activeSection}
              onChanged={() => void loadStats()}
            />
          )}

          {activeSection === 'website' && <AdminSettingsPanel mode="website" />}

          {activeSection === 'logo' && <BrandingEditor />}

          {activeSection === 'homepage' && <HomepageImageEditor />}

          {activeSection === 'security' && <AdminSettingsPanel mode="security" />}
        </main>
      </div>
    </div>
  );
}
