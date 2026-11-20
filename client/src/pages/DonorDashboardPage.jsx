import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Utensils, AlertTriangle, ShieldCheck, Plus, Package } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function DonorDashboardPage() {
  const { user, organisation } = useAuth();
  const isVerified = organisation?.verificationStatus === 'VERIFIED';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900">
            {organisation?.name || 'Donor Dashboard'}
          </h1>
          <p className="text-sm text-charcoal-500 mt-1">
            Jaipur Surplus Food Recovery • {organisation?.area || 'Jaipur'}
          </p>
        </div>

        <div>
          {isVerified ? (
            <Link
              to="/donor/listings/new"
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold bg-forest-900 text-white hover:bg-forest-800 transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>List Surplus Food</span>
            </Link>
          ) : (
            <button
              disabled
              title="Verification required"
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl font-semibold bg-charcoal-300 text-charcoal-600 cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              <span>List Surplus (Verification Required)</span>
            </button>
          )}
        </div>
      </div>

      {/* Verification Notice Banner */}
      {!isVerified && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start space-x-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <h4 className="font-bold">Account Verification Pending</h4>
            <p className="mt-1 text-xs text-amber-800 leading-relaxed">
              Your organisation registration is currently <strong>{organisation?.verificationStatus}</strong>. To ensure food safety and trust, our admin team verifies every donor before listings can be published. You can view your details in Profile Settings.
            </p>
          </div>
        </div>
      )}

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm">
          <p className="text-xs font-semibold text-charcoal-500 uppercase">Verification Status</p>
          <div className="mt-2 flex items-center space-x-2">
            <ShieldCheck className={`w-5 h-5 ${isVerified ? 'text-green-600' : 'text-amber-500'}`} />
            <span className="text-lg font-bold text-charcoal-900">{organisation?.verificationStatus}</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm">
          <p className="text-xs font-semibold text-charcoal-500 uppercase">Active Listings</p>
          <p className="mt-2 text-2xl font-bold text-charcoal-900">0</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm">
          <p className="text-xs font-semibold text-charcoal-500 uppercase">Pending Requests</p>
          <p className="mt-2 text-2xl font-bold text-charcoal-900">0</p>
        </div>
      </div>
    </div>
  );
}
