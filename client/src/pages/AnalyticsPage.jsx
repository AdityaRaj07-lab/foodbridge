import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import {
  BarChart3,
  TrendingUp,
  Clock,
  ShieldCheck,
  Building,
  CheckCircle2,
  AlertOctagon,
  RefreshCw,
  Info,
  Scale,
  Package,
  Layers,
  Droplet,
  Calendar,
  Filter,
  CheckSquare,
  Square,
  AlertCircle,
  XCircle,
  HelpCircle,
} from 'lucide-react';

const UNIT_ICONS = {
  PORTIONS: Layers,
  KG: Scale,
  LITRES: Droplet,
  PACKETS: Package,
};

const UNIT_LABELS = {
  PORTIONS: 'Cooked Portions (Meals)',
  KG: 'Weight (Kilograms)',
  LITRES: 'Volume (Litres)',
  PACKETS: 'Packaged Food (Packets)',
};

/**
 * Pure SVG Accessible Bar Chart Component
 * Renders comparative bars for Listed, Collected, Delivered, and Failed quantities.
 */
function UnitBarChart({ unit, data }) {
  const listed = Number(data?.listed) || 0;
  const collected = Number(data?.collected) || 0;
  const delivered = Number(data?.delivered) || 0;
  const failed = Number(data?.failed) || 0;

  const maxVal = Math.max(listed, collected, delivered, failed, 1);

  const bars = [
    { label: 'Listed', value: listed, color: '#475569', fillClass: 'fill-slate-600', textClass: 'text-slate-600' },
    { label: 'Collected', value: collected, color: '#d97706', fillClass: 'fill-amber-600', textClass: 'text-amber-600' },
    { label: 'Delivered', value: delivered, color: '#059669', fillClass: 'fill-emerald-600', textClass: 'text-emerald-600' },
    { label: 'Failed', value: failed, color: '#dc2626', fillClass: 'fill-rose-600', textClass: 'text-rose-600' },
  ];

  const chartHeight = 130;
  const chartWidth = 260;
  const barWidth = 36;
  const gap = 24;
  const startX = 22;

  if (maxVal === 1 && listed === 0 && collected === 0 && delivered === 0 && failed === 0) {
    return (
      <div className="h-40 flex flex-col items-center justify-center text-center p-4 bg-charcoal-50/60 rounded-xl border border-dashed border-charcoal-200">
        <AlertCircle className="w-6 h-6 text-charcoal-400 mb-1" />
        <span className="text-xs font-semibold text-charcoal-600">No {unit} recorded yet</span>
        <span className="text-[11px] text-charcoal-400">Measurements will appear once listings are created</span>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight + 35}`}
        className="w-full h-40 max-w-[320px] mx-auto select-none"
        role="img"
        aria-label={`${unit} comparative chart`}
      >
        {/* Baseline grid */}
        <line
          x1="10"
          y1={chartHeight}
          x2={chartWidth - 10}
          y2={chartHeight}
          stroke="#cbd5e1"
          strokeWidth="1.5"
          strokeDasharray="2 2"
        />

        {bars.map((bar, i) => {
          const barHeight = Math.max(Math.round((bar.value / maxVal) * (chartHeight - 30)), bar.value > 0 ? 6 : 2);
          const x = startX + i * (barWidth + gap);
          const y = chartHeight - barHeight;

          return (
            <g key={bar.label} className="group cursor-default">
              {/* Value label above bar */}
              <text
                x={x + barWidth / 2}
                y={y - 5}
                textAnchor="middle"
                className="text-[11px] font-bold fill-charcoal-700"
                style={{ fontSize: '10px' }}
              >
                {bar.value}
              </text>

              {/* Bar Rect */}
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx="4"
                className={`${bar.fillClass} transition-all duration-300 hover:opacity-80`}
              />

              {/* Category label below baseline */}
              <text
                x={x + barWidth / 2}
                y={chartHeight + 16}
                textAnchor="middle"
                className="text-[10px] font-medium fill-charcoal-500"
                style={{ fontSize: '10px' }}
              >
                {bar.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function AnalyticsPage() {
  const { user, isAuthenticated } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [viewMode, setViewMode] = useState(isAuthenticated && !isAdmin ? 'org' : 'platform'); // 'org' | 'platform'
  const [includeDemo, setIncludeDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [orgData, setOrgData] = useState(null);
  const [platformData, setPlatformData] = useState(null);
  const [timeseriesData, setTimeseriesData] = useState(null);
  const [timeseriesInterval, setTimeseriesInterval] = useState('day');
  const [selectedTimeseriesUnit, setSelectedTimeseriesUnit] = useState('PORTIONS');
  const [error, setError] = useState(null);

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const demoParam = includeDemo ? '?includeDemo=true' : '?includeDemo=false';
      
      const platformRes = await api.get(`/analytics/platform${demoParam}`);
      setPlatformData(platformRes.data.data);

      if (isAuthenticated && user?.organisationId) {
        try {
          const orgRes = await api.get(`/analytics/summary${demoParam}`);
          setOrgData(orgRes.data.data);
        } catch (orgErr) {
          console.warn('Could not load org analytics:', orgErr);
        }
      }

      if (isAdmin) {
        try {
          const tsRes = await api.get(`/admin/analytics/timeseries?interval=${timeseriesInterval}&includeDemo=${includeDemo}`);
          setTimeseriesData(tsRes.data.data);
        } catch (tsErr) {
          console.warn('Could not load timeseries analytics:', tsErr);
        }
      }
    } catch (err) {
      console.error('Analytics load error:', err);
      setError(err.response?.data?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [isAuthenticated, user?.organisationId, includeDemo, timeseriesInterval]);

  const activeData = viewMode === 'org' && orgData ? orgData : platformData;
  const isOrgView = viewMode === 'org' && orgData;
  const ops = activeData?.operationalVelocity || activeData?.operational || {};

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <RefreshCw className="w-8 h-8 animate-spin text-forest-600 mx-auto mb-4" />
        <p className="text-charcoal-600 font-medium">Loading verifiable redistribution analytics...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-charcoal-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <span className="p-2.5 bg-forest-900 text-white rounded-xl shadow">
              <BarChart3 className="w-6 h-6 text-accent-400" />
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900 tracking-tight">
                Honest Impact Analytics
              </h1>
              <p className="text-xs sm:text-sm text-charcoal-500 font-medium">
                Transparent Redistribution Accounting • Jaipur, Rajasthan (Asia/Kolkata)
              </p>
            </div>
          </div>
        </div>

        {/* View Controls & Demo Toggle */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Include Demo Toggle */}
          <label className="flex items-center gap-2 px-3 py-1.5 bg-white border border-charcoal-200 rounded-xl cursor-pointer hover:bg-charcoal-50 transition shadow-sm text-xs font-semibold text-charcoal-700 select-none">
            <input
              type="checkbox"
              checked={includeDemo}
              onChange={(e) => setIncludeDemo(e.target.checked)}
              className="rounded text-forest-600 focus:ring-forest-500 h-4 w-4"
            />
            <span>Include Demo Data</span>
          </label>

          {/* Org vs Platform Toggle */}
          <div className="flex items-center gap-1 bg-charcoal-100 p-1 rounded-xl">
            {isAuthenticated && orgData && (
              <button
                onClick={() => setViewMode('org')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'org'
                    ? 'bg-white text-forest-900 shadow-sm'
                    : 'text-charcoal-600 hover:text-charcoal-900'
                }`}
              >
                My Organisation
              </button>
            )}
            <button
              onClick={() => setViewMode('platform')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'platform'
                  ? 'bg-white text-forest-900 shadow-sm'
                  : 'text-charcoal-600 hover:text-charcoal-900'
              }`}
            >
              Jaipur Platform Totals
            </button>
          </div>
        </div>
      </div>

      {/* Demo Data Notice */}
      {includeDemo && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertOctagon className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>
              <strong>Demo Data Active:</strong> Output includes simulated test data prefixed with{' '}
              <span className="font-mono bg-amber-100 px-1 py-0.5 rounded font-bold">[DEMO DATA]</span>.
            </span>
          </div>
          <button
            onClick={() => setIncludeDemo(false)}
            className="text-amber-800 underline hover:text-amber-950 font-semibold text-[11px]"
          >
            Show Real Only
          </button>
        </div>
      )}

      {/* Accounting Principles & Definitions Panel */}
      <div className="bg-forest-50/70 border border-forest-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-forest-900 font-bold text-sm">
            <Info className="w-4 h-4 text-forest-700" />
            <span>Accounting Principles & Metric Definitions (Section 11)</span>
          </div>
          <span className="text-[11px] font-bold text-forest-700 bg-forest-100 px-2 py-0.5 rounded-full">
            Measured Values Only • Zero Extrapolations
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-forest-950">
          <div className="bg-white/90 p-3 rounded-xl border border-forest-100 shadow-sm space-y-1">
            <span className="font-extrabold text-forest-900 block">1. Listed</span>
            <p className="text-charcoal-600 text-[11px] leading-relaxed">
              Total <code className="font-mono bg-charcoal-100 px-1 rounded">quantityTotal</code> of listings that were published (reached AVAILABLE), including later cancelled or expired ones.
            </p>
          </div>

          <div className="bg-white/90 p-3 rounded-xl border border-forest-100 shadow-sm space-y-1">
            <span className="font-extrabold text-amber-800 block">2. Collected</span>
            <p className="text-charcoal-600 text-[11px] leading-relaxed">
              Quantity of requests that reached <code className="font-mono bg-charcoal-100 px-1 rounded">COLLECTED</code> or <code className="font-mono bg-charcoal-100 px-1 rounded">DELIVERED</code> upon donor departure.
            </p>
          </div>

          <div className="bg-white/90 p-3 rounded-xl border border-forest-100 shadow-sm space-y-1">
            <span className="font-extrabold text-emerald-800 block">3. Delivered</span>
            <p className="text-charcoal-600 text-[11px] leading-relaxed">
              Sum of <code className="font-mono bg-charcoal-100 px-1 rounded">quantityReceived</code> for requests in <code className="font-mono bg-charcoal-100 px-1 rounded">DELIVERED</code>. Only this counts as a successful handover.
            </p>
          </div>

          <div className="bg-white/90 p-3 rounded-xl border border-forest-100 shadow-sm space-y-1">
            <span className="font-extrabold text-rose-800 block">4. Failed / Unsafe</span>
            <p className="text-charcoal-600 text-[11px] leading-relaxed">
              Requests rejected during physical inspection, cancelled, or expired. Strictly excluded from delivered figures.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-forest-950 pt-1">
          <div className="bg-white/80 p-2.5 rounded-lg border border-forest-100">
            <strong>Completion Rate:</strong> <code className="font-mono text-forest-800">DELIVERED ÷ ACCEPTED</code> requests.
          </div>
          <div className="bg-white/80 p-2.5 rounded-lg border border-forest-100">
            <strong>Listing-to-Delivery Conversion:</strong> <code className="font-mono text-forest-800">Delivered ÷ Listed</code> quantity per isolated unit.
          </div>
          <div className="bg-white/80 p-2.5 rounded-lg border border-forest-100">
            <strong>Participation:</strong> Distinct donors with ≥1 listing; distinct recipients with ≥1 delivered transfer.
          </div>
        </div>

        <div className="text-[11px] text-forest-800 bg-white/70 p-2.5 rounded-lg border border-forest-100 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-700 flex-shrink-0" />
          <span>
            <strong>Mandatory Reporting Boundary:</strong> Measured values only; no estimates. Never converts or aggregates across units. We do not report fabricated CO2 offset, meals-saved, or hunger indices.
          </span>
        </div>
      </div>

      {/* Units Segregated Cards Grid with SVG Bar Charts & Adjacent Tables */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-forest-600" />
            {isOrgView ? 'Your Organisation Breakdown by Unit' : 'Jaipur City Redistribution by Unit'}
          </h2>
          <span className="text-xs text-charcoal-500 font-medium">Strict unit isolation</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {['PORTIONS', 'KG', 'LITRES', 'PACKETS'].map((unitKey) => {
            const Icon = UNIT_ICONS[unitKey];
            const unitData = activeData?.byUnit?.[unitKey] || {
              listed: 0,
              requested: 0,
              collected: 0,
              delivered: 0,
              failed: 0,
              conversionRate: 0,
            };

            const conversionRate = unitData.conversionRate ?? (
              unitData.listed > 0
                ? ((unitData.delivered / unitData.listed) * 100).toFixed(1)
                : 0
            );

            return (
              <div
                key={unitKey}
                className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm space-y-5 hover:border-charcoal-300 transition-all"
              >
                {/* Unit Header */}
                <div className="flex items-center justify-between border-b border-charcoal-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2.5 bg-forest-50 text-forest-800 rounded-xl">
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="font-extrabold text-charcoal-900 text-base">{unitKey}</h3>
                      <p className="text-xs text-charcoal-500">{UNIT_LABELS[unitKey]}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full">
                      {conversionRate}% conversion
                    </span>
                  </div>
                </div>

                {/* Body: SVG Chart on Left/Top, Exact Figures Table on Right/Bottom */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  {/* SVG Bar Chart */}
                  <div className="bg-charcoal-50/50 p-3 rounded-xl border border-charcoal-100">
                    <span className="text-[11px] font-bold text-charcoal-500 block mb-2 text-center uppercase tracking-wider">
                      Redistribution Funnel
                    </span>
                    <UnitBarChart unit={unitKey} data={unitData} />
                  </div>

                  {/* Table of Figures */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-charcoal-200 text-charcoal-400 font-semibold">
                          <th className="pb-1.5">Stage</th>
                          <th className="pb-1.5 text-right">Quantity</th>
                          <th className="pb-1.5 text-right">% of Listed</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-charcoal-100">
                        <tr>
                          <td className="py-2 text-charcoal-700 font-medium">1. Listed</td>
                          <td className="py-2 text-right font-mono font-bold text-slate-800">
                            {unitData.listed}
                          </td>
                          <td className="py-2 text-right text-charcoal-400 font-mono">100%</td>
                        </tr>
                        <tr>
                          <td className="py-2 text-charcoal-700 font-medium">2. Requested</td>
                          <td className="py-2 text-right font-mono text-charcoal-700">
                            {unitData.requested}
                          </td>
                          <td className="py-2 text-right text-charcoal-400 font-mono">
                            {unitData.listed > 0 ? `${Math.round((unitData.requested / unitData.listed) * 100)}%` : '—'}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 text-amber-700 font-medium">3. Collected</td>
                          <td className="py-2 text-right font-mono font-bold text-amber-700">
                            {unitData.collected}
                          </td>
                          <td className="py-2 text-right text-charcoal-400 font-mono">
                            {unitData.listed > 0 ? `${Math.round((unitData.collected / unitData.listed) * 100)}%` : '—'}
                          </td>
                        </tr>
                        <tr className="bg-emerald-50/50">
                          <td className="py-2 text-emerald-800 font-bold">4. Delivered</td>
                          <td className="py-2 text-right font-mono font-black text-emerald-700 text-sm">
                            {unitData.delivered}
                          </td>
                          <td className="py-2 text-right font-bold text-emerald-700 font-mono">
                            {conversionRate}%
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 text-rose-700 font-medium">5. Failed / Unsafe</td>
                          <td className="py-2 text-right font-mono font-bold text-rose-600">
                            {unitData.failed}
                          </td>
                          <td className="py-2 text-right text-charcoal-400 font-mono">
                            {unitData.listed > 0 ? `${Math.round((unitData.failed / unitData.listed) * 100)}%` : '—'}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Operational Velocity & Network Velocity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Operational Turnaround Velocity */}
        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-charcoal-100 pb-3">
            <h3 className="text-base font-bold text-charcoal-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-forest-600" />
              Operational Velocity & Turnaround
            </h3>
            <span className="text-xs font-semibold px-2.5 py-0.5 bg-charcoal-100 text-charcoal-700 rounded-md">
              Audit Timestamps
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-charcoal-50 rounded-xl border border-charcoal-100">
              <span className="text-xs font-semibold text-charcoal-500 block">Listing → Acceptance</span>
              <p className="text-2xl font-black text-charcoal-900 mt-1">
                {ops?.avgListingToAcceptanceMinutes ?? '—'}{' '}
                <span className="text-xs font-normal text-charcoal-500">mins</span>
              </p>
              <span className="text-[11px] text-charcoal-400 mt-0.5 block">Matching & reservation speed</span>
            </div>

            <div className="p-4 bg-charcoal-50 rounded-xl border border-charcoal-100">
              <span className="text-xs font-semibold text-charcoal-500 block">Acceptance → Delivery</span>
              <p className="text-2xl font-black text-charcoal-900 mt-1">
                {ops?.avgAcceptanceToDeliveryMinutes ?? '—'}{' '}
                <span className="text-xs font-normal text-charcoal-500">mins</span>
              </p>
              <span className="text-[11px] text-charcoal-400 mt-0.5 block">Physical handover transit time</span>
            </div>
          </div>

          {/* Transfer Completion & Fallouts */}
          <div className="bg-charcoal-50/50 p-4 rounded-xl border border-charcoal-100 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="text-charcoal-600 font-semibold">Request Completion Rate:</span>
              <span className="font-mono font-bold text-emerald-700 text-sm">
                {ops?.completionRate || '100%'}
              </span>
            </div>
            <div className="w-full bg-charcoal-200 h-2 rounded-full overflow-hidden">
              <div
                className="bg-emerald-600 h-2 rounded-full"
                style={{ width: ops?.completionRate || '100%' }}
              />
            </div>
            <p className="text-[11px] text-charcoal-400">
              Calculated as <code className="font-mono">DELIVERED ÷ ACCEPTED</code> transfers.
            </p>
          </div>

          {/* Counts of Failed, Cancelled, Expired */}
          <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
            <div className="p-2 bg-rose-50 border border-rose-100 rounded-lg">
              <span className="text-rose-800 font-bold block text-sm font-mono">
                {ops?.counts?.failedRequests || 0}
              </span>
              <span className="text-[10px] text-rose-600 font-medium">Failed Requests</span>
            </div>
            <div className="p-2 bg-amber-50 border border-amber-100 rounded-lg">
              <span className="text-amber-800 font-bold block text-sm font-mono">
                {(ops?.counts?.cancelledRequests || 0) + (ops?.counts?.cancelledListings || 0)}
              </span>
              <span className="text-[10px] text-amber-600 font-medium">Cancelled Total</span>
            </div>
            <div className="p-2 bg-slate-50 border border-slate-100 rounded-lg">
              <span className="text-slate-800 font-bold block text-sm font-mono">
                {(ops?.counts?.expiredRequests || 0) + (ops?.counts?.expiredListings || 0)}
              </span>
              <span className="text-[10px] text-slate-600 font-medium">Expired Total</span>
            </div>
          </div>
        </div>

        {/* Network Participation & Transparency */}
        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-charcoal-100 pb-3">
            <h3 className="text-base font-bold text-charcoal-900 flex items-center gap-2">
              <Building className="w-5 h-5 text-forest-600" />
              Jaipur Institutional Participation
            </h3>
            <span className="text-xs font-semibold px-2.5 py-0.5 bg-forest-50 text-forest-700 rounded-md">
              Jaipur Network
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-charcoal-50 rounded-xl border border-charcoal-100">
              <span className="text-xs font-semibold text-charcoal-500 block">Active Donors</span>
              <p className="text-2xl font-black text-forest-800 mt-1">
                {ops?.participation?.activeDonorsWithListings ?? ops?.activeDonors ?? 0}
              </p>
              <span className="text-[11px] text-charcoal-400 mt-0.5 block">Hotels, Caterers & Cafes</span>
            </div>

            <div className="p-4 bg-charcoal-50 rounded-xl border border-charcoal-100">
              <span className="text-xs font-semibold text-charcoal-500 block">Active Recipients</span>
              <p className="text-2xl font-black text-forest-800 mt-1">
                {ops?.participation?.activeRecipientsWithDelivered ?? ops?.activeRecipients ?? 0}
              </p>
              <span className="text-[11px] text-charcoal-400 mt-0.5 block">Shelters & Community Pantries</span>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center py-2 border-b border-charcoal-100">
              <span className="text-charcoal-600">Total Listings Handled:</span>
              <span className="font-mono font-bold text-charcoal-900">
                {ops?.totalListings || 0}
              </span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-charcoal-100">
              <span className="text-charcoal-600">Total Requests Processed:</span>
              <span className="font-mono font-bold text-charcoal-900">
                {ops?.totalRequests || 0}
              </span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-charcoal-100">
              <span className="text-charcoal-600">Completed Transfers (Delivered):</span>
              <span className="font-mono font-black text-emerald-700">
                {ops?.deliveredTransfers || 0}
              </span>
            </div>
          </div>

          <div className="p-3 bg-forest-50/60 rounded-xl border border-forest-100 text-[11px] text-forest-900">
            <strong>Accountability Standard:</strong> Participation is strictly measured by completed actions on the platform, not passive registrations.
          </div>
        </div>
      </div>

      {/* Admin Timeseries Panel (Shown only to Administrators) */}
      {isAdmin && timeseriesData && (
        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-charcoal-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-charcoal-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-forest-600" />
                Administrative Redistribution Timeseries
              </h3>
              <p className="text-xs text-charcoal-500">
                Daily and weekly aggregated transfer quantities across Jaipur.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedTimeseriesUnit}
                onChange={(e) => setSelectedTimeseriesUnit(e.target.value)}
                className="text-xs font-semibold px-2.5 py-1.5 border border-charcoal-200 rounded-lg bg-white"
              >
                {['PORTIONS', 'KG', 'LITRES', 'PACKETS'].map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>

              <div className="flex bg-charcoal-100 p-0.5 rounded-lg text-xs font-semibold">
                <button
                  onClick={() => setTimeseriesInterval('day')}
                  className={`px-2.5 py-1 rounded-md ${timeseriesInterval === 'day' ? 'bg-white text-forest-900 shadow-xs' : 'text-charcoal-600'}`}
                >
                  Day
                </button>
                <button
                  onClick={() => setTimeseriesInterval('week')}
                  className={`px-2.5 py-1 rounded-md ${timeseriesInterval === 'week' ? 'bg-white text-forest-900 shadow-xs' : 'text-charcoal-600'}`}
                >
                  Week
                </button>
              </div>
            </div>
          </div>

          {/* Timeseries Bar Chart or Table */}
          {timeseriesData.timeseries.filter((t) => t.unit === selectedTimeseriesUnit).length === 0 ? (
            <div className="p-8 text-center bg-charcoal-50 rounded-xl border border-dashed border-charcoal-200 text-xs text-charcoal-500">
              No delivered transfers recorded for {selectedTimeseriesUnit} in this time window.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-charcoal-200 text-charcoal-400 font-semibold">
                    <th className="pb-2">Date Bucket ({timeseriesInterval})</th>
                    <th className="pb-2 text-right">Unit</th>
                    <th className="pb-2 text-right">Completed Transfers</th>
                    <th className="pb-2 text-right">Delivered Quantity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal-100">
                  {timeseriesData.timeseries
                    .filter((t) => t.unit === selectedTimeseriesUnit)
                    .map((item, idx) => (
                      <tr key={idx} className="hover:bg-charcoal-50">
                        <td className="py-2.5 font-medium text-charcoal-900">
                          {item.dateBucket ? new Date(item.dateBucket).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="py-2.5 text-right font-mono text-charcoal-600">{item.unit}</td>
                        <td className="py-2.5 text-right font-mono font-bold text-charcoal-800">
                          {item.deliveredTransfers}
                        </td>
                        <td className="py-2.5 text-right font-mono font-black text-emerald-700">
                          {item.deliveredQuantity} {item.unit.toLowerCase()}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Safety Policy & Human Consumption Guarantee */}
      <footer className="bg-white p-5 rounded-2xl border border-charcoal-200 text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-extrabold">
          <ShieldCheck className="w-4 h-4 text-green-700" />
          Exclusively for Direct Human Consumption
        </div>
        <p className="text-xs text-charcoal-500 max-w-2xl mx-auto">
          FoodBridge Jaipur operates under strict food recovery guidelines. Surplus food is never diverted to animal feed or composting.
          FoodBridge does not certify food safety. All transfers require recipient physical inspection at handover.
        </p>
      </footer>
    </div>
  );
}
