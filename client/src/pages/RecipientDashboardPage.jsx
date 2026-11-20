import React from 'react';
import { useAuth } from '../context/AuthContext';
import { HeartHandshake, AlertTriangle, ShieldCheck, MapPin, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function RecipientDashboardPage() {
  const { user, organisation } = useAuth();
  const isVerified = organisation?.verificationStatus === 'VERIFIED';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900">
            {organisation?.name || 'Recipient Dashboard'}
          </h1>
          <p className="text-sm text-charcoal-500 mt-1">
            Jaipur Food Redistribution • {organisation?.area || 'Jaipur'}
          </p>
        </div>

        <div>
          <Link
            to="/browse"
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold bg-forest-900 text-white hover:bg-forest-800 transition shadow-sm"
          >
            <Search className="w-4 h-4" />
            <span>Browse Available Surplus</span>
          </Link>
        </div>
      </div>

      {!isVerified && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start space-x-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <h4 className="font-bold">Verification Pending</h4>
            <p className="mt-1 text-xs text-amber-800 leading-relaxed">
              Your recipient organisation is currently <strong>{organisation?.verificationStatus}</strong>. You can browse listings in approximate view, but claiming food requires verified status from our administrative team.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm">
          <p className="text-xs font-semibold text-charcoal-500 uppercase">Verification Status</p>
          <div className="mt-2 flex items-center space-x-2">
            <ShieldCheck className={`w-5 h-5 ${isVerified ? 'text-green-600' : 'text-amber-500'}`} />
            <span className="text-lg font-bold text-charcoal-900">{organisation?.verificationStatus}</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm">
          <p className="text-xs font-semibold text-charcoal-500 uppercase">Incoming Donations</p>
          <p className="mt-2 text-2xl font-bold text-charcoal-900">0</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm">
          <p className="text-xs font-semibold text-charcoal-500 uppercase">Service Radius</p>
          <p className="mt-2 text-2xl font-bold text-charcoal-900">10 km</p>
        </div>
      </div>
    </div>
  );
}
