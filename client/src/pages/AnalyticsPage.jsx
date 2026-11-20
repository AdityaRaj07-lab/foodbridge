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

export default function AnalyticsPage() {
  const { user, isAuthenticated } = useAuth();
  const [viewMode, setViewMode] = useState(isAuthenticated ? 'org' : 'platform'); // 'org' | 'platform'
  const [loading, setLoading] = useState(true);
  const [orgData, setOrgData] = useState(null);
  const [platformData, setPlatformData] = useState(null);
  const [error, setError] = useState(null);

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const platformRes = await api.get('/analytics/platform');
      setPlatformData(platformRes.data.data);

      if (isAuthenticated && user?.organisationId) {
        try {
          const orgRes = await api.get('/analytics/summary');
          setOrgData(orgRes.data.data);
        } catch (orgErr) {
          console.warn('Could not load org analytics:', orgErr);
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
  }, [isAuthenticated, user?.organisationId]);

  const activeData = viewMode === 'org' && orgData ? orgData : platformData;
  const isOrgView = viewMode === 'org' && orgData;

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <RefreshCw className="w-8 h-8 animate-spin text-forest-600 mx-auto mb-4" />
        <p className="text-charcoal-600">Loading verifiable redistribution analytics...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-charcoal-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <span className="p-2 bg-forest-900 text-white rounded-xl shadow">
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

        {/* View Mode Toggle */}
        <div className="flex items-center gap-2 bg-charcoal-100 p-1 rounded-xl">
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

      {/* Accounting Principles & Definitions Panel */}
      <div className="bg-forest-50/70 border border-forest-200 rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-forest-900 font-bold text-sm">
          <Info className="w-4 h-4 text-forest-700" />
          <span>Accounting Principles & Definitions (Section 11)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs text-forest-950">
          <div className="bg-white/80 p-3 rounded-xl border border-forest-100">
            <span className="font-extrabold text-forest-800 block mb-0.5">1. Listed</span>
            Total surplus food committed and published on the platform by verified food donors.
          </div>
          <div className="bg-white/80 p-3 rounded-xl border border-forest-100">
            <span className="font-extrabold text-forest-800 block mb-0.5">2. Collected</span>
            Surplus retrieved and timestamped by the recipient or donor upon departure from donor premises.
          </div>
          <div className="bg-white/80 p-3 rounded-xl border border-forest-100">
            <span className="font-extrabold text-forest-800 block mb-0.5">3. Delivered</span>
            Inspected quantity physically received, verified for safety, and accepted by the recipient.
          </div>
          <div className="bg-white/80 p-3 rounded-xl border border-forest-100">
            <span className="font-extrabold text-red-700 block mb-0.5">4. Failed / Unsafe</span>
            Quantities rejected at handover, cancelled, or expired. Strictly excluded from delivered impact.
          </div>
        </div>
        <div className="text-[11px] text-forest-800 bg-white/60 p-2.5 rounded-lg border border-forest-100">
          <strong>Mandatory Reporting Boundary:</strong> FoodBridge reports quantities partitioned strictly by unit (<code className="font-mono">PORTIONS</code>, <code className="font-mono">KG</code>, <code className="font-mono">LITRES</code>, <code className="font-mono">PACKETS</code>). We never convert or add across units (e.g., 10 kg + 20 portions is never reported as 30). We do not claim fabricated CO2 offset or tree equivalence metrics.
        </div>
      </div>

      {/* Units Segregated Cards Grid */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
          <Layers className="w-5 h-5 text-forest-600" />
          {isOrgView ? 'Your Organisation Breakdown by Unit' : 'Jaipur City Redistribution by Unit'}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {['PORTIONS', 'KG', 'LITRES', 'PACKETS'].map((unitKey) => {
            const Icon = UNIT_ICONS[unitKey];
            const unitData = activeData?.byUnit?.[unitKey] || {
              listed: 0,
              requested: 0,
              collected: 0,
              delivered: 0,
              failed: 0,
            };

            const efficiency =
              unitData.listed > 0
                ? Math.round((unitData.delivered / unitData.listed) * 100)
                : unitData.requested > 0
                ? Math.round((unitData.delivered / unitData.requested) * 100)
                : 0;

            return (
              <div
                key={unitKey}
                className="bg-white p-5 rounded-2xl border border-charcoal-200 shadow-sm space-y-4 hover:border-charcoal-300 transition-all"
              >
                <div className="flex items-center justify-between border-b border-charcoal-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="p-2 bg-charcoal-50 text-forest-700 rounded-lg">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="font-extrabold text-charcoal-900 text-sm">{unitKey}</h3>
                      <p className="text-[11px] text-charcoal-400">{UNIT_LABELS[unitKey]}</p>
                    </div>
                  </div>
                  <span className="text-xs font-black px-2 py-0.5 bg-forest-100 text-forest-800 rounded-full">
                    {efficiency}% eff.
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-charcoal-50">
                    <span className="text-charcoal-500">Listed:</span>
                    <span className="font-mono font-bold text-charcoal-900">
                      {unitData.listed} {unitKey.toLowerCase()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-charcoal-50">
                    <span className="text-charcoal-500">Requested:</span>
                    <span className="font-mono font-bold text-charcoal-900">
                      {unitData.requested} {unitKey.toLowerCase()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-charcoal-50">
                    <span className="text-charcoal-500">Collected:</span>
                    <span className="font-mono font-bold text-amber-700">
                      {unitData.collected} {unitKey.toLowerCase()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-charcoal-50">
                    <span className="text-charcoal-500 font-semibold text-emerald-800">Delivered:</span>
                    <span className="font-mono font-black text-emerald-600 text-sm">
                      {unitData.delivered} {unitKey.toLowerCase()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-charcoal-500">Failed / Rejected:</span>
                    <span className="font-mono font-semibold text-red-600">
                      {unitData.failed} {unitKey.toLowerCase()}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Operational Velocity & Network Velocity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-charcoal-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-forest-600" />
            Operational Turnaround Velocity
          </h3>
          <p className="text-xs text-charcoal-500">
            Time elapsed across critical handover phases, validating logistical responsiveness in Jaipur.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="p-4 bg-charcoal-50 rounded-xl border border-charcoal-100">
              <span className="text-xs font-semibold text-charcoal-500 block">Listing → Acceptance</span>
              <p className="text-2xl font-black text-charcoal-900 mt-1">
                {activeData?.operationalVelocity?.avgListingToAcceptanceMinutes ??
                  activeData?.operational?.avgListingToAcceptanceMinutes ??
                  '—'}{' '}
                <span className="text-xs font-normal text-charcoal-500">mins</span>
              </p>
              <span className="text-[11px] text-charcoal-400 mt-0.5 block">Average matching turnaround</span>
            </div>

            <div className="p-4 bg-charcoal-50 rounded-xl border border-charcoal-100">
              <span className="text-xs font-semibold text-charcoal-500 block">Acceptance → Delivery</span>
              <p className="text-2xl font-black text-charcoal-900 mt-1">
                {activeData?.operationalVelocity?.avgAcceptanceToDeliveryMinutes ??
                  activeData?.operational?.avgAcceptanceToDeliveryMinutes ??
                  '—'}{' '}
                <span className="text-xs font-normal text-charcoal-500">mins</span>
              </p>
              <span className="text-[11px] text-charcoal-400 mt-0.5 block">Average physical transit time</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-charcoal-900 flex items-center gap-2">
            <Building className="w-5 h-5 text-forest-600" />
            Jaipur Partner Network
          </h3>
          <p className="text-xs text-charcoal-500">
            Verified institutional participants actively engaged in local surplus recovery.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="p-4 bg-charcoal-50 rounded-xl border border-charcoal-100">
              <span className="text-xs font-semibold text-charcoal-500 block">Verified Donors</span>
              <p className="text-2xl font-black text-forest-700 mt-1">
                {platformData?.operationalVelocity?.activeVerifiedDonors || 0}
              </p>
              <span className="text-[11px] text-charcoal-400 mt-0.5 block">Hotels, Caterers, Cafes</span>
            </div>

            <div className="p-4 bg-charcoal-50 rounded-xl border border-charcoal-100">
              <span className="text-xs font-semibold text-charcoal-500 block">Verified Recipients</span>
              <p className="text-2xl font-black text-forest-700 mt-1">
                {platformData?.operationalVelocity?.activeVerifiedRecipients || 0}
              </p>
              <span className="text-[11px] text-charcoal-400 mt-0.5 block">Shelters, Community Kitchens</span>
            </div>
          </div>
        </div>
      </div>

      {/* Safety Policy & Human Consumption Guarantee */}
      <footer className="bg-white p-5 rounded-2xl border border-charcoal-200 text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-extrabold">
          <ShieldCheck className="w-4 h-4 text-green-700" />
          Exclusively for Direct Human Consumption
        </div>
        <p className="text-xs text-charcoal-500 max-w-2xl mx-auto">
          FoodBridge Jaipur operates under strict food recovery guidelines. Surplus food is never diverted to animal feed or composting.
          FoodBridge does not certify food safety; all transfers require recipient physical inspection at handover.
        </p>
      </footer>
    </div>
  );
}
