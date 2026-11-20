import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import {
  Shield,
  Users,
  Building,
  AlertTriangle,
  FileText,
  CheckCircle,
  XCircle,
  Search,
  Filter,
  Eye,
  Slash,
  RefreshCw,
  Clock,
  MapPin,
  ChevronRight,
  AlertOctagon,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview'); // overview, reports, verifications, orgs, listings, actions
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Tab data states
  const [reports, setReports] = useState([]);
  const [reportFilter, setReportFilter] = useState({ status: '', type: '' });
  const [verifications, setVerifications] = useState([]);
  const [organisations, setOrganisations] = useState([]);
  const [orgSearch, setOrgSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState('');
  const [listings, setListings] = useState([]);
  const [listingSearch, setListingSearch] = useState('');
  const [actions, setActions] = useState([]);

  // Modal states
  const [activeModal, setActiveModal] = useState(null); // 'resolveReport', 'suspendOrg', 'suspendListing', 'verifyOrg'
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalReason, setModalReason] = useState('');
  const [modalStatus, setModalStatus] = useState('RESOLVED');
  const [modalSubmitting, setModalSubmitting] = useState(false);

  // Load stats
  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data.data.stats);
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  };

  // Load reports
  const fetchReports = async () => {
    try {
      let query = '?';
      if (reportFilter.status) query += `status=${reportFilter.status}&`;
      if (reportFilter.type) query += `type=${reportFilter.type}&`;
      const res = await api.get(`/admin/reports${query}`);
      setReports(res.data.data.reports || []);
    } catch (err) {
      console.error('Failed to load reports:', err);
    }
  };

  // Load verification queue
  const fetchVerifications = async () => {
    try {
      const res = await api.get('/verification/admin/queue');
      setVerifications(res.data.data.records || []);
    } catch (err) {
      console.error('Failed to load verifications:', err);
    }
  };

  // Load organisations
  const fetchOrganisations = async () => {
    try {
      let query = '?';
      if (orgFilter) query += `status=${orgFilter}&`;
      if (orgSearch) query += `search=${encodeURIComponent(orgSearch)}&`;
      const res = await api.get(`/admin/organisations${query}`);
      setOrganisations(res.data.data.organisations || []);
    } catch (err) {
      console.error('Failed to load organisations:', err);
    }
  };

  // Load listings
  const fetchListings = async () => {
    try {
      let query = '?';
      if (listingSearch) query += `search=${encodeURIComponent(listingSearch)}&`;
      const res = await api.get(`/admin/listings${query}`);
      setListings(res.data.data.listings || []);
    } catch (err) {
      console.error('Failed to load listings:', err);
    }
  };

  // Load audit actions
  const fetchActions = async () => {
    try {
      const res = await api.get('/admin/actions');
      setActions(res.data.data.actions || []);
    } catch (err) {
      console.error('Failed to load actions:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await fetchStats();
      setLoading(false);
    };
    init();
  }, []);

  useEffect(() => {
    if (activeTab === 'reports') fetchReports();
    if (activeTab === 'verifications') fetchVerifications();
    if (activeTab === 'orgs') fetchOrganisations();
    if (activeTab === 'listings') fetchListings();
    if (activeTab === 'actions') fetchActions();
  }, [activeTab, reportFilter, orgFilter, orgSearch, listingSearch]);

  // Modal Handlers
  const handleResolveReport = async () => {
    if (!modalReason.trim() || modalReason.trim().length < 3) {
      alert('Please provide a resolution note of at least 3 characters.');
      return;
    }
    setModalSubmitting(true);
    try {
      await api.post(`/admin/reports/${selectedItem.id}/resolve`, {
        status: modalStatus,
        resolution: modalReason,
      });
      setActiveModal(null);
      setModalReason('');
      setSelectedItem(null);
      fetchReports();
      fetchStats();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to resolve report');
    } finally {
      setModalSubmitting(false);
    }
  };

  const handleSuspendOrg = async () => {
    if (!modalReason.trim() || modalReason.trim().length < 5) {
      alert('Mandatory suspension reason of at least 5 characters required.');
      return;
    }
    setModalSubmitting(true);
    try {
      await api.post(`/admin/organisations/${selectedItem.id}/suspend`, {
        reason: modalReason,
      });
      setActiveModal(null);
      setModalReason('');
      setSelectedItem(null);
      fetchOrganisations();
      fetchStats();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to suspend organisation');
    } finally {
      setModalSubmitting(false);
    }
  };

  const handleSuspendListing = async () => {
    if (!modalReason.trim() || modalReason.trim().length < 5) {
      alert('Mandatory suspension reason of at least 5 characters required.');
      return;
    }
    setModalSubmitting(true);
    try {
      await api.post(`/admin/listings/${selectedItem.id}/suspend`, {
        reason: modalReason,
      });
      setActiveModal(null);
      setModalReason('');
      setSelectedItem(null);
      fetchListings();
      fetchStats();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to suspend listing');
    } finally {
      setModalSubmitting(false);
    }
  };

  const handleVerificationDecision = async (decision) => {
    if (!modalReason.trim()) {
      alert('A review note is required.');
      return;
    }
    setModalSubmitting(true);
    try {
      await api.post(`/verification/admin/${selectedItem.id}/decision`, {
        decision,
        note: modalReason,
      });
      setActiveModal(null);
      setModalReason('');
      setSelectedItem(null);
      fetchVerifications();
      fetchStats();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to submit decision');
    } finally {
      setModalSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <RefreshCw className="w-8 h-8 animate-spin text-forest-600 mx-auto mb-4" />
        <p className="text-charcoal-600">Loading administrative platform data...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-charcoal-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <span className="p-2 bg-charcoal-900 text-white rounded-xl shadow">
              <Shield className="w-6 h-6 text-emerald-400" />
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900 tracking-tight">
                Platform Governance & Oversight
              </h1>
              <p className="text-xs sm:text-sm text-charcoal-500 font-medium">
                Jaipur City Operational Command • Human Consumption Only Guarantee
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              fetchStats();
              if (activeTab === 'reports') fetchReports();
              if (activeTab === 'verifications') fetchVerifications();
              if (activeTab === 'orgs') fetchOrganisations();
              if (activeTab === 'listings') fetchListings();
              if (activeTab === 'actions') fetchActions();
            }}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-charcoal-700 bg-white border border-charcoal-200 rounded-xl hover:bg-charcoal-50 shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-charcoal-200 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-charcoal-500 uppercase tracking-wider">Open Reports</p>
            <span className={`p-1.5 rounded-lg ${stats?.reports?.open > 0 ? 'bg-red-100 text-red-700' : 'bg-charcoal-100 text-charcoal-500'}`}>
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <p className={`text-2xl font-black mt-2 ${stats?.reports?.open > 0 ? 'text-red-600' : 'text-charcoal-900'}`}>
            {stats?.reports?.open || 0}
          </p>
          <p className="text-xs text-charcoal-400 mt-1">Requiring immediate triage</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-charcoal-200 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-charcoal-500 uppercase tracking-wider">Pending Orgs</p>
            <span className="p-1.5 rounded-lg bg-amber-100 text-amber-700">
              <Building className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-amber-600 mt-2">
            {stats?.organisations?.pending || 0}
          </p>
          <p className="text-xs text-charcoal-400 mt-1">{stats?.organisations?.verified || 0} verified</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-charcoal-200 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-charcoal-500 uppercase tracking-wider">Active Listings</p>
            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
              <CheckCircle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-charcoal-900 mt-2">
            {stats?.listings?.available || 0}
          </p>
          <p className="text-xs text-charcoal-400 mt-1">{stats?.listings?.total || 0} total created</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-charcoal-200 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-charcoal-500 uppercase tracking-wider">Delivered Portions</p>
            <span className="p-1.5 rounded-lg bg-blue-100 text-blue-700">
              <FileText className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-charcoal-900 mt-2">
            {stats?.requests?.delivered || 0}
          </p>
          <p className="text-xs text-charcoal-400 mt-1">{stats?.requests?.total || 0} total requests</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-charcoal-200 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-charcoal-500 uppercase tracking-wider">Registered Users</p>
            <span className="p-1.5 rounded-lg bg-charcoal-100 text-charcoal-700">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-charcoal-900 mt-2">
            {stats?.users?.total || 0}
          </p>
          <p className="text-xs text-charcoal-400 mt-1">{stats?.users?.donors || 0} donors • {stats?.users?.recipients || 0} recip</p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-charcoal-200 flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Dashboard Overview', icon: Shield },
          { id: 'reports', label: `Issue Reports (${stats?.reports?.open || 0})`, icon: AlertTriangle, alert: stats?.reports?.open > 0 },
          { id: 'verifications', label: `Verification Queue (${stats?.organisations?.pending || 0})`, icon: Building },
          { id: 'orgs', label: 'Organisations Oversight', icon: Users },
          { id: 'listings', label: 'Food Listings', icon: FileText },
          { id: 'actions', label: 'Admin Audit Log', icon: Clock },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all ${
                isActive
                  ? 'border-forest-600 text-forest-700 bg-forest-50/50 rounded-t-xl'
                  : 'border-transparent text-charcoal-600 hover:text-charcoal-900 hover:border-charcoal-300'
              }`}
            >
              <Icon className={`w-4 h-4 ${tab.alert ? 'text-red-600 animate-pulse' : ''}`} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <Shield className="w-5 h-5 text-forest-600" />
              Food Safety & Governance Protocol
            </h2>
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-2">
              <p className="font-bold flex items-center gap-1.5">
                <AlertOctagon className="w-4 h-4 text-amber-700 flex-shrink-0" />
                Mandatory Operational Principle
              </p>
              <p>
                FoodBridge operates strictly for direct <strong>human consumption</strong>. Surplus food listed on this platform is never diverted to animal feed, industrial processing, composting, or biogas digestion.
              </p>
              <p>
                Per <em>Food Safety and Standards Act (FSSAI)</em> and donor protection guidelines, all recipients inspect food condition upon physical handover before confirming receipt.
              </p>
            </div>
            <div className="space-y-3 pt-2">
              <div className="flex justify-between items-center text-xs py-2 border-b border-charcoal-100">
                <span className="text-charcoal-500">Target Operational Geography</span>
                <span className="font-semibold text-charcoal-900">Jaipur, Rajasthan (Asia/Kolkata)</span>
              </div>
              <div className="flex justify-between items-center text-xs py-2 border-b border-charcoal-100">
                <span className="text-charcoal-500">Matching Engine Logic</span>
                <span className="font-semibold text-charcoal-900">Rule-based explainable split allocation (Section 8.5)</span>
              </div>
              <div className="flex justify-between items-center text-xs py-2 border-b border-charcoal-100">
                <span className="text-charcoal-500">Verification Gate</span>
                <span className="font-semibold text-charcoal-900">Manual admin review of registration & FSSAI</span>
              </div>
              <div className="flex justify-between items-center text-xs py-2">
                <span className="text-charcoal-500">Handover Accountability</span>
                <span className="font-semibold text-charcoal-900">Two-sided timestamps (COLLECTED + DELIVERED)</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              Quick Action Center
            </h2>
            <p className="text-xs text-charcoal-500">
              Direct access to priority moderation workflows across the FoodBridge Jaipur network.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => setActiveTab('reports')}
                className="p-4 rounded-xl border border-charcoal-200 hover:border-red-500 hover:bg-red-50/40 text-left transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-red-700">Triage Reports</span>
                  <ChevronRight className="w-4 h-4 text-charcoal-400" />
                </div>
                <p className="text-xs text-charcoal-500 mt-1">Review urgent complaints & unsafe food alerts</p>
              </button>

              <button
                onClick={() => setActiveTab('verifications')}
                className="p-4 rounded-xl border border-charcoal-200 hover:border-amber-500 hover:bg-amber-50/40 text-left transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-700">Verification Queue</span>
                  <ChevronRight className="w-4 h-4 text-charcoal-400" />
                </div>
                <p className="text-xs text-charcoal-500 mt-1">Approve pending NGOs, shelters, and restaurants</p>
              </button>

              <button
                onClick={() => setActiveTab('orgs')}
                className="p-4 rounded-xl border border-charcoal-200 hover:border-forest-500 hover:bg-forest-50/40 text-left transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-forest-700">Organisations</span>
                  <ChevronRight className="w-4 h-4 text-charcoal-400" />
                </div>
                <p className="text-xs text-charcoal-500 mt-1">Inspect credentials or suspend non-compliant members</p>
              </button>

              <button
                onClick={() => setActiveTab('actions')}
                className="p-4 rounded-xl border border-charcoal-200 hover:border-blue-500 hover:bg-blue-50/40 text-left transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-700">Audit Trail</span>
                  <ChevronRight className="w-4 h-4 text-charcoal-400" />
                </div>
                <p className="text-xs text-charcoal-500 mt-1">Track administrative modifications and decisions</p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ISSUE REPORTS */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-2xl border border-charcoal-200">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-charcoal-500 uppercase">Filters:</span>
              <select
                value={reportFilter.status}
                onChange={(e) => setReportFilter({ ...reportFilter, status: e.target.value })}
                className="px-3 py-1.5 text-xs border border-charcoal-200 rounded-lg bg-white font-medium"
              >
                <option value="">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="RESOLVED">Resolved</option>
                <option value="DISMISSED">Dismissed</option>
              </select>

              <select
                value={reportFilter.type}
                onChange={(e) => setReportFilter({ ...reportFilter, type: e.target.value })}
                className="px-3 py-1.5 text-xs border border-charcoal-200 rounded-lg bg-white font-medium"
              >
                <option value="">All Types</option>
                <option value="UNSAFE_FOOD">Unsafe Food</option>
                <option value="NO_SHOW">No Show</option>
                <option value="QUANTITY_MISMATCH">Quantity Mismatch</option>
                <option value="MISLEADING_LISTING">Misleading Listing</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <p className="text-xs text-charcoal-500">
              Showing <strong>{reports.length}</strong> reported incidents
            </p>
          </div>

          {reports.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-charcoal-200">
              <CheckCircle className="w-12 h-12 text-forest-500 mx-auto mb-3" />
              <h3 className="text-base font-bold text-charcoal-800">No issue reports match criteria</h3>
              <p className="text-xs text-charcoal-500 mt-1">The system currently has zero unresolved reports matching your filters.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((report) => {
                const isUrgent = report.type === 'UNSAFE_FOOD';
                return (
                  <div
                    key={report.id}
                    className={`bg-white p-5 rounded-2xl border transition-all ${
                      isUrgent
                        ? 'border-red-300 bg-red-50/20 shadow-sm'
                        : 'border-charcoal-200'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                              isUrgent
                                ? 'bg-red-600 text-white animate-pulse'
                                : 'bg-charcoal-100 text-charcoal-700'
                            }`}
                          >
                            {report.type}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-xs font-bold ${
                              report.status === 'OPEN'
                                ? 'bg-red-100 text-red-800'
                                : report.status === 'UNDER_REVIEW'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-green-100 text-green-800'
                            }`}
                          >
                            {report.status}
                          </span>
                          <span className="text-xs text-charcoal-400">
                            {new Date(report.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                          </span>
                        </div>

                        <p className="text-sm font-semibold text-charcoal-900 pt-1">
                          {report.description}
                        </p>

                        <div className="flex flex-wrap gap-4 text-xs text-charcoal-500 pt-1">
                          <span>
                            Reported by: <strong>{report.reportedBy?.fullName}</strong> ({report.reportedBy?.email} • {report.reportedBy?.role})
                          </span>
                          {report.request?.listing?.title && (
                            <span>Listing: <strong>{report.request.listing.title}</strong></span>
                          )}
                        </div>

                        {report.resolution && (
                          <div className="mt-3 p-3 bg-charcoal-50 rounded-xl border border-charcoal-200 text-xs">
                            <span className="font-bold text-charcoal-700">Resolution Note:</span>{' '}
                            <span className="text-charcoal-600">{report.resolution}</span>
                            {report.resolvedAt && (
                              <span className="block text-[11px] text-charcoal-400 mt-1">
                                Resolved at: {new Date(report.resolvedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex-shrink-0 flex items-center gap-2">
                        {report.status === 'OPEN' || report.status === 'UNDER_REVIEW' ? (
                          <button
                            onClick={() => {
                              setSelectedItem(report);
                              setModalStatus('RESOLVED');
                              setModalReason('');
                              setActiveModal('resolveReport');
                            }}
                            className="px-3.5 py-1.5 bg-forest-600 text-white rounded-xl text-xs font-bold hover:bg-forest-700 shadow-sm"
                          >
                            Review / Resolve
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setSelectedItem(report);
                              setModalStatus(report.status);
                              setModalReason(report.resolution || '');
                              setActiveModal('resolveReport');
                            }}
                            className="px-3 py-1.5 border border-charcoal-200 text-charcoal-700 rounded-xl text-xs font-semibold hover:bg-charcoal-50"
                          >
                            Edit Resolution
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: VERIFICATION QUEUE */}
      {activeTab === 'verifications' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-charcoal-200">
            <div>
              <h3 className="text-sm font-bold text-charcoal-900">Organisation Verification Queue</h3>
              <p className="text-xs text-charcoal-500">
                Verify legal credentials and FSSAI licenses before organisations can publish food listings or claim surplus.
              </p>
            </div>
            <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold">
              {verifications.length} Pending Requests
            </span>
          </div>

          {verifications.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-charcoal-200">
              <CheckCircle className="w-12 h-12 text-forest-500 mx-auto mb-3" />
              <h3 className="text-base font-bold text-charcoal-800">Verification queue clear</h3>
              <p className="text-xs text-charcoal-500 mt-1">There are no pending organisation verification requests.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {verifications.map((rec) => (
                <div key={rec.id} className="bg-white p-5 rounded-2xl border border-charcoal-200 shadow-sm space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-charcoal-900 text-base">{rec.org?.name}</span>
                        <span className="px-2 py-0.5 bg-charcoal-100 text-charcoal-700 rounded text-xs font-bold">
                          {rec.org?.type}
                        </span>
                        <span className="text-xs text-charcoal-400">
                          Applied: {new Date(rec.createdAt).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      <p className="text-xs text-charcoal-600 mt-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-charcoal-400" />
                        {rec.org?.addressLine}, {rec.org?.area}, Jaipur • Phone: {rec.org?.contactPhone}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedItem(rec);
                          setModalReason('All credentials, registration documents and physical address verified.');
                          setActiveModal('verifyOrg');
                        }}
                        className="px-3 py-1.5 bg-forest-600 text-white rounded-xl text-xs font-bold hover:bg-forest-700 shadow-sm"
                      >
                        Review Decision
                      </button>
                    </div>
                  </div>

                  {rec.submitted && (
                    <div className="p-3 bg-charcoal-50 rounded-xl text-xs grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <span className="font-semibold text-charcoal-500">Registration No:</span>{' '}
                        <span className="text-charcoal-900 font-mono">{rec.submitted.registrationNumber || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-charcoal-500">FSSAI License:</span>{' '}
                        <span className="text-charcoal-900 font-mono">{rec.submitted.fssaiNumber || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-charcoal-500">Document URL:</span>{' '}
                        {rec.submitted.documentUrl ? (
                          <a href={rec.submitted.documentUrl} target="_blank" rel="noreferrer" className="text-forest-600 underline">
                            View Document
                          </a>
                        ) : (
                          <span className="text-charcoal-400">None attached</span>
                        )}
                      </div>
                      {rec.submitted.notes && (
                        <div className="sm:col-span-3 pt-1">
                          <span className="font-semibold text-charcoal-500">Applicant Notes:</span>{' '}
                          <span className="text-charcoal-700">{rec.submitted.notes}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ORGANISATIONS OVERSIGHT */}
      {activeTab === 'orgs' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-2xl border border-charcoal-200">
            <div className="relative flex-1 w-full sm:max-w-xs">
              <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by name or area..."
                value={orgSearch}
                onChange={(e) => setOrgSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-charcoal-200 rounded-lg"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={orgFilter}
                onChange={(e) => setOrgFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-charcoal-200 rounded-lg bg-white font-medium"
              >
                <option value="">All Verification Statuses</option>
                <option value="VERIFIED">Verified</option>
                <option value="PENDING">Pending</option>
                <option value="REJECTED">Rejected</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-charcoal-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-charcoal-50 text-charcoal-500 font-bold border-b border-charcoal-200">
                  <tr>
                    <th className="px-4 py-3">Organisation Name</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Area (Jaipur)</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Listings / Users</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal-100">
                  {organisations.map((org) => (
                    <tr key={org.id} className="hover:bg-charcoal-50/50">
                      <td className="px-4 py-3">
                        <p className="font-bold text-charcoal-900">{org.name}</p>
                        <p className="text-[11px] text-charcoal-400">{org.contactPhone}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-charcoal-700">{org.type}</td>
                      <td className="px-4 py-3 text-charcoal-600">{org.area}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                            org.verificationStatus === 'VERIFIED'
                              ? 'bg-green-100 text-green-800'
                              : org.verificationStatus === 'PENDING'
                              ? 'bg-amber-100 text-amber-800'
                              : org.verificationStatus === 'SUSPENDED'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-charcoal-100 text-charcoal-700'
                          }`}
                        >
                          {org.verificationStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-charcoal-500">
                        {org._count?.listings || 0} listings • {org._count?.users || 0} users
                      </td>
                      <td className="px-4 py-3 text-right">
                        {org.verificationStatus !== 'SUSPENDED' ? (
                          <button
                            onClick={() => {
                              setSelectedItem(org);
                              setModalReason('');
                              setActiveModal('suspendOrg');
                            }}
                            className="px-2.5 py-1 text-red-600 border border-red-200 rounded-lg hover:bg-red-50 font-bold text-[11px]"
                          >
                            Suspend Org
                          </button>
                        ) : (
                          <span className="text-red-500 font-semibold text-[11px]">Suspended</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: LISTINGS OVERSIGHT */}
      {activeTab === 'listings' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-2xl border border-charcoal-200">
            <div className="relative flex-1 w-full sm:max-w-xs">
              <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search listings by title..."
                value={listingSearch}
                onChange={(e) => setListingSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-charcoal-200 rounded-lg"
              />
            </div>
            <p className="text-xs text-charcoal-500">
              Showing <strong>{listings.length}</strong> surplus listings
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-charcoal-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-charcoal-50 text-charcoal-500 font-bold border-b border-charcoal-200">
                  <tr>
                    <th className="px-4 py-3">Listing Title</th>
                    <th className="px-4 py-3">Donor Organisation</th>
                    <th className="px-4 py-3">Quantity & Unit</th>
                    <th className="px-4 py-3">Pickup Deadline</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal-100">
                  {listings.map((l) => (
                    <tr key={l.id} className="hover:bg-charcoal-50/50">
                      <td className="px-4 py-3">
                        <p className="font-bold text-charcoal-900">{l.title}</p>
                        <p className="text-[11px] text-charcoal-400">{l.pickupArea}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-charcoal-700">{l.donorOrg?.name}</td>
                      <td className="px-4 py-3 font-mono font-bold text-charcoal-800">
                        {l.quantityTotal} {l.unit}
                      </td>
                      <td className="px-4 py-3 text-charcoal-600">
                        {new Date(l.pickupDeadline).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                            l.status === 'AVAILABLE'
                              ? 'bg-green-100 text-green-800'
                              : l.status === 'COMPLETED'
                              ? 'bg-blue-100 text-blue-800'
                              : l.status === 'CANCELLED'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-charcoal-100 text-charcoal-700'
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {l.status !== 'CANCELLED' && l.status !== 'COMPLETED' ? (
                          <button
                            onClick={() => {
                              setSelectedItem(l);
                              setModalReason('');
                              setActiveModal('suspendListing');
                            }}
                            className="px-2.5 py-1 text-red-600 border border-red-200 rounded-lg hover:bg-red-50 font-bold text-[11px]"
                          >
                            Suspend Listing
                          </button>
                        ) : (
                          <span className="text-charcoal-400 text-[11px]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: AUDIT TRAIL */}
      {activeTab === 'actions' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-charcoal-200">
            <h3 className="text-sm font-bold text-charcoal-900">Administrative Audit Trail</h3>
            <p className="text-xs text-charcoal-500">
              Immutable logging of all regulatory decisions, suspensions, and report resolutions.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-charcoal-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-charcoal-50 text-charcoal-500 font-bold border-b border-charcoal-200">
                  <tr>
                    <th className="px-4 py-3">Timestamp (IST)</th>
                    <th className="px-4 py-3">Administrator</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Target</th>
                    <th className="px-4 py-3">Reason / Resolution Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal-100">
                  {actions.map((act) => (
                    <tr key={act.id} className="hover:bg-charcoal-50/50">
                      <td className="px-4 py-3 text-charcoal-500 whitespace-nowrap">
                        {new Date(act.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                      </td>
                      <td className="px-4 py-3 font-semibold text-charcoal-800">
                        {act.admin?.fullName || act.admin?.email}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-forest-700">{act.action}</td>
                      <td className="px-4 py-3 text-charcoal-600">
                        {act.targetType} ({act.targetId.slice(0, 8)}...)
                      </td>
                      <td className="px-4 py-3 text-charcoal-700 italic max-w-xs truncate">
                        "{act.reason}"
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: RESOLVE REPORT */}
      {activeModal === 'resolveReport' && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-charcoal-200">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-charcoal-900 text-lg">Resolve Issue Report</h3>
              <button onClick={() => setActiveModal(null)} className="text-charcoal-400 hover:text-charcoal-600">
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-charcoal-50 rounded-xl space-y-1">
                <p><strong>Incident Type:</strong> {selectedItem.type}</p>
                <p><strong>Description:</strong> {selectedItem.description}</p>
                <p><strong>Reported By:</strong> {selectedItem.reportedBy?.fullName} ({selectedItem.reportedBy?.email})</p>
              </div>

              <div>
                <label className="block font-bold text-charcoal-700 mb-1">Triage Decision Status</label>
                <select
                  value={modalStatus}
                  onChange={(e) => setModalStatus(e.target.value)}
                  className="w-full p-2 border border-charcoal-200 rounded-lg text-xs"
                >
                  <option value="RESOLVED">RESOLVED (Action Taken & Resolved)</option>
                  <option value="UNDER_REVIEW">UNDER_REVIEW (Active Investigation)</option>
                  <option value="DISMISSED">DISMISSED (Invalid or Duplicate Report)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-charcoal-700 mb-1">
                  Mandatory Resolution / Action Note *
                </label>
                <textarea
                  rows={3}
                  value={modalReason}
                  onChange={(e) => setModalReason(e.target.value)}
                  placeholder="Describe corrective actions taken or justification for decision..."
                  className="w-full p-2 border border-charcoal-200 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 border border-charcoal-200 rounded-xl text-xs font-semibold text-charcoal-600"
              >
                Cancel
              </button>
              <button
                onClick={handleResolveReport}
                disabled={modalSubmitting}
                className="px-4 py-2 bg-forest-600 hover:bg-forest-700 text-white rounded-xl text-xs font-bold shadow-sm"
              >
                {modalSubmitting ? 'Saving...' : 'Confirm Resolution'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: SUSPEND ORGANISATION */}
      {activeModal === 'suspendOrg' && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-charcoal-200">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-red-600 text-lg flex items-center gap-2">
                <AlertOctagon className="w-5 h-5" />
                Suspend Organisation
              </h3>
              <button onClick={() => setActiveModal(null)} className="text-charcoal-400 hover:text-charcoal-600">
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <p className="text-charcoal-700">
                You are about to suspend <strong>{selectedItem.name}</strong> ({selectedItem.type}).
                This will automatically cancel all active surplus listings and active requests, release holds, and notify organisation users.
              </p>

              <div>
                <label className="block font-bold text-charcoal-700 mb-1">
                  Mandatory Suspension Reason (Min 5 chars) *
                </label>
                <textarea
                  rows={3}
                  value={modalReason}
                  onChange={(e) => setModalReason(e.target.value)}
                  placeholder="e.g. FSSAI hygiene non-compliance, reported food spoilage, repeated no-shows..."
                  className="w-full p-2 border border-charcoal-200 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 border border-charcoal-200 rounded-xl text-xs font-semibold text-charcoal-600"
              >
                Cancel
              </button>
              <button
                onClick={handleSuspendOrg}
                disabled={modalSubmitting}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-sm"
              >
                {modalSubmitting ? 'Suspending...' : 'Confirm Suspension'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: SUSPEND LISTING */}
      {activeModal === 'suspendListing' && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-charcoal-200">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-red-600 text-lg flex items-center gap-2">
                <AlertOctagon className="w-5 h-5" />
                Quarantine / Suspend Surplus Listing
              </h3>
              <button onClick={() => setActiveModal(null)} className="text-charcoal-400 hover:text-charcoal-600">
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <p className="text-charcoal-700">
                Quarantining <strong>{selectedItem.title}</strong> will cancel all outstanding reservation requests, release portion holds, and prevent any collection.
              </p>

              <div>
                <label className="block font-bold text-charcoal-700 mb-1">
                  Mandatory Quarantine Reason (Min 5 chars) *
                </label>
                <textarea
                  rows={3}
                  value={modalReason}
                  onChange={(e) => setModalReason(e.target.value)}
                  placeholder="e.g. Broken temperature cold chain, misleading description, expired shelf life..."
                  className="w-full p-2 border border-charcoal-200 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 border border-charcoal-200 rounded-xl text-xs font-semibold text-charcoal-600"
              >
                Cancel
              </button>
              <button
                onClick={handleSuspendListing}
                disabled={modalSubmitting}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-sm"
              >
                {modalSubmitting ? 'Quarantining...' : 'Quarantine Listing'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: VERIFY ORGANISATION */}
      {activeModal === 'verifyOrg' && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-charcoal-200">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-charcoal-900 text-lg">Organisation Verification Decision</h3>
              <button onClick={() => setActiveModal(null)} className="text-charcoal-400 hover:text-charcoal-600">
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-charcoal-50 rounded-xl space-y-1">
                <p><strong>Organisation:</strong> {selectedItem.org?.name}</p>
                <p><strong>Type:</strong> {selectedItem.org?.type}</p>
                <p><strong>Address:</strong> {selectedItem.org?.addressLine}, {selectedItem.org?.area}</p>
              </div>

              <div>
                <label className="block font-bold text-charcoal-700 mb-1">
                  Reviewer Notes / Feedback to Organisation *
                </label>
                <textarea
                  rows={3}
                  value={modalReason}
                  onChange={(e) => setModalReason(e.target.value)}
                  placeholder="Record verification check findings, government registry validation notes..."
                  className="w-full p-2 border border-charcoal-200 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                onClick={() => handleVerificationDecision('REJECTED')}
                disabled={modalSubmitting}
                className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold"
              >
                Reject
              </button>
              <button
                onClick={() => handleVerificationDecision('NEEDS_INFO')}
                disabled={modalSubmitting}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold"
              >
                Request Info
              </button>
              <button
                onClick={() => handleVerificationDecision('VERIFIED')}
                disabled={modalSubmitting}
                className="px-4 py-2 bg-forest-600 hover:bg-forest-700 text-white rounded-xl text-xs font-bold shadow-sm"
              >
                Approve & Verify
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
