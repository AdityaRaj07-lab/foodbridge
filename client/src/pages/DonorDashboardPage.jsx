import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import { Utensils, AlertTriangle, ShieldCheck, Plus, Package, Clock, MapPin, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function DonorDashboardPage() {
  const { user, organisation } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  const isVerified = organisation?.verificationStatus === 'VERIFIED';

  useEffect(() => {
    fetchMyListings();
  }, []);

  const fetchMyListings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/listings?mine=true');
      setListings(res.data.data.listings || []);
    } catch (err) {
      console.error('Failed to load donor listings', err);
    } finally {
      setLoading(false);
    }
  };

  const activeCount = listings.filter((l) => l.status === 'AVAILABLE' || l.status === 'FULLY_ALLOCATED').length;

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
              Your organisation registration is currently <strong>{organisation?.verificationStatus}</strong>. To ensure food safety and trust, our admin team verifies every donor before listings can be published. You can submit documents in <Link to="/profile" className="underline font-bold">Profile & Settings</Link>.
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
          <p className="mt-2 text-2xl font-bold text-charcoal-900">{activeCount}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm">
          <p className="text-xs font-semibold text-charcoal-500 uppercase">Total Listed Batches</p>
          <p className="mt-2 text-2xl font-bold text-charcoal-900">{listings.length}</p>
        </div>
      </div>

      {/* Listings Section */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-charcoal-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-charcoal-900">Your Surplus Listings</h2>
          {isVerified && (
            <Link
              to="/donor/listings/new"
              className="text-xs font-bold text-forest-800 hover:text-forest-950 underline"
            >
              + Create New Listing
            </Link>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-10">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-forest-900"></div>
          </div>
        ) : listings.length === 0 ? (
          <div className="text-center py-12 bg-cream-50 rounded-2xl border border-charcoal-200 p-6">
            <Package className="w-10 h-10 text-charcoal-400 mx-auto mb-2" />
            <h3 className="font-bold text-charcoal-800 text-sm">No surplus listings created yet</h3>
            <p className="text-xs text-charcoal-500 mt-1 max-w-sm mx-auto">
              When your kitchen or banquet produces edible surplus, list it here for matching with verified Jaipur relief organisations.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {listings.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-2xl border border-charcoal-200 hover:border-forest-700 transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      item.status === 'AVAILABLE' ? 'bg-green-100 text-green-800' :
                      item.status === 'CANCELLED' ? 'bg-red-100 text-red-800' :
                      'bg-charcoal-100 text-charcoal-700'
                    }`}>
                      {item.status}
                    </span>
                    <span className="text-xs font-semibold text-charcoal-500">
                      {item.category?.name}
                    </span>
                    {item.isDemo && <span className="badge-demo text-[10px]">DEMO</span>}
                  </div>
                  <h4 className="font-bold text-charcoal-900 text-base">{item.title}</h4>
                  <p className="text-xs text-charcoal-600 flex items-center space-x-3">
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>Deadline: {new Date(item.pickupDeadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <MapPin className="w-3.5 h-3.5 text-forest-700" />
                      <span>{item.pickupArea}</span>
                    </span>
                  </p>
                </div>

                <div className="flex items-center space-x-4 self-end sm:self-center">
                  <div className="text-right">
                    <span className="text-xl font-extrabold text-forest-900">{item.quantityTotal}</span>
                    <span className="text-[10px] font-bold text-charcoal-500 block uppercase">{item.unit}</span>
                  </div>

                  <Link
                    to={`/listings/${item.id}`}
                    className="p-2.5 rounded-xl bg-forest-50 hover:bg-forest-100 text-forest-900 font-semibold text-xs flex items-center space-x-1 border border-forest-200"
                  >
                    <span>Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
