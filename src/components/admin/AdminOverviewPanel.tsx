import type { AdminStats } from '../../types';

interface AdminOverviewPanelProps {
  stats: AdminStats | null;
  mode: 'overview' | 'reports';
  onQuickJump: (section: 'properties' | 'users' | 'inquiries') => void;
}

export function AdminOverviewPanel({ stats, mode, onQuickJump }: AdminOverviewPanelProps) {
  if (!stats) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
        Loading real-time database statistics...
      </div>
    );
  }

  const kpis = [
    { label: 'Total Properties', value: stats.totalProperties },
    { label: 'Approved (Available)', value: stats.approvedCount },
    { label: 'For Sale', value: stats.forSaleCount },
    { label: 'For Rent', value: stats.forRentCount },
    { label: 'Pending Approval', value: stats.pendingCount },
    { label: 'Rejected', value: stats.rejectedCount },
    { label: 'Rented / Sold', value: stats.rentedCount + stats.soldCount },
    { label: 'Total Users', value: stats.totalUsers },
    { label: 'Total Administrators', value: stats.totalAdmins },
    { label: 'Total Agents', value: stats.totalAgents },
    { label: 'Total Customers', value: stats.totalCustomers },
    { label: 'Total Inquiries', value: stats.totalInquiries },
  ];

  const maxCityTotal = Math.max(1, ...stats.byCity.map((c) => c.total));
  const maxCatCount = Math.max(1, ...stats.byCategory.map((c) => c.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#102A43]">
            {mode === 'reports' ? 'Reports & Analytics' : 'Executive Overview'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Live metrics aggregated directly from the GURYASAMO database across all Somali cities.
          </p>
        </div>
        {mode === 'overview' && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onQuickJump('properties')}
              className="px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Manage Properties
            </button>
            <button
              type="button"
              onClick={() => onQuickJump('users')}
              className="px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Manage Users & Admins
            </button>
            <button
              type="button"
              onClick={() => onQuickJump('inquiries')}
              className="px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              View Inquiries ({stats.newInquiriesCount} New)
            </button>
          </div>
        )}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {kpis.map((item) => (
          <div key={item.label} className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs text-slate-500">{item.label}</div>
            <div className="font-display text-2xl font-bold text-[#102A43] mt-1 tabular-nums">
              {item.value.toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      {/* City Breakdown Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#102A43]">
          Inventory Distribution by City
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">City</th>
                <th className="py-2.5 px-4 font-semibold text-right">Available</th>
                <th className="py-2.5 px-4 font-semibold text-right">For Sale</th>
                <th className="py-2.5 px-4 font-semibold text-right">For Rent</th>
                <th className="py-2.5 px-4 font-semibold text-right">Total</th>
                <th className="py-2.5 pl-4 font-semibold w-44">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {stats.byCity.map((row) => (
                <tr key={row.city} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-semibold text-[#102A43]">{row.city}</td>
                  <td className="py-2.5 px-4 text-right text-emerald-700 font-medium">
                    {row.available}
                  </td>
                  <td className="py-2.5 px-4 text-right text-slate-700">{row.sale}</td>
                  <td className="py-2.5 px-4 text-right text-slate-700">{row.rent}</td>
                  <td className="py-2.5 px-4 text-right font-semibold text-[#102A43]">
                    {row.total}
                  </td>
                  <td className="py-2.5 pl-4">
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#102A43]"
                        style={{ width: `${Math.round((row.total / maxCityTotal) * 100)}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category Distribution */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#102A43]">
          Inventory by Property Category
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stats.byCategory.map((cat) => (
            <div key={cat.category} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-800">{cat.category}</span>
                <span className="font-mono text-xs font-semibold text-[#102A43] tabular-nums">
                  {cat.count}
                </span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#D4AF37]"
                  style={{ width: `${Math.round((cat.count / maxCatCount) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
