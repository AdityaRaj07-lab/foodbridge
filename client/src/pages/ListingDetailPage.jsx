import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Utensils,
  Clock,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  ArrowLeft,
  Share2,
  Calendar,
  AlertCircle,
  Building,
  CheckCircle2,
  Lock,
} from 'lucide-react';

const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

export default function ListingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, organisation } = useAuth();

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requestQuantity, setRequestQuantity] = useState(1);
  const [requestAckInspection, setRequestAckInspection] = useState(false);
  const [requestNote, setRequestNote] = useState('');
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  const [requestError, setRequestError] = useState(null);

  useEffect(() => {
    fetchListing();
  }, [id]);

  const fetchListing = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/listings/${id}`);
      setListing(res.data.data.listing);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load listing details.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelListing = async () => {
    if (!window.confirm('Are you sure you want to cancel this listing? All active holds will be released.')) {
      return;
    }
    setCancelLoading(true);
    try {
      await api.post(`/listings/${id}/cancel`, { reason: 'Cancelled by donor' });
      await fetchListing();
    } catch (err) {
      alert(err.response?.data?.error?.message || 'Failed to cancel listing');
    } finally {
      setCancelLoading(false);
    }
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    if (!requestAckInspection) {
      setRequestError('You must acknowledge that you will inspect food safety at handover');
      return;
    }
    try {
      setRequestSubmitting(true);
      setRequestError(null);
      const res = await api.post(`/listings/${id}/requests`, {
        quantity: Number(requestQuantity),
        recipientAckInspection: true,
        note: requestNote || undefined,
      });
      const newReqId = res.data.data.request.id;
      navigate(`/requests/${newReqId}`);
    } catch (err) {
      console.error('Failed to create request', err);
      setRequestError(err.response?.data?.error?.message || 'Failed to submit request');
    } finally {
      setRequestSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20 min-h-[50vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-forest-900"></div>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="max-w-md mx-auto py-16 px-4 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-charcoal-900">Listing Not Found</h2>
        <p className="text-xs text-charcoal-500 mt-1">{error || 'The requested listing does not exist.'}</p>
        <Link to="/browse" className="mt-4 inline-block text-xs font-bold text-forest-800 underline">
          Return to Browse
        </Link>
      </div>
    );
  }

  const isOwner = user && user.organisationId === listing.donorOrgId;
  const isRecipient = user?.role === 'RECIPIENT';
  const isVerifiedRecipient = isRecipient && organisation?.verificationStatus === 'VERIFIED';

  const formatDateTime = (isoStr) => {
    if (!isoStr) return 'N/A';
    return new Date(isoStr).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  const diffTime = new Date(listing.pickupDeadline) - new Date();
  const hoursLeft = Math.floor(diffTime / (1000 * 60 * 60));
  const minsLeft = Math.floor((diffTime % (1000 * 60 * 60)) / (1000 * 60));
  const isExpired = diffTime <= 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Back button */}
      <div>
        <Link
          to="/browse"
          className="inline-flex items-center space-x-1 text-xs font-bold text-charcoal-600 hover:text-charcoal-900"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          <span>Back to Surplus Browse</span>
        </Link>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Food Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-charcoal-200 shadow-sm space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2 flex-wrap gap-1">
                  {listing.isDemo && (
                    <span className="badge-demo text-[10px]">DEMO DATA</span>
                  )}
                  <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-forest-100 text-forest-800 border border-forest-200">
                    {listing.category?.name || 'Cooked meals'}
                  </span>
                  {listing.isVegetarian && (
                    <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-green-50 text-green-700 border border-green-200">
                      100% Vegetarian
                    </span>
                  )}
                  <span className={`px-2.5 py-0.5 rounded text-xs font-bold uppercase ${
                    listing.status === 'AVAILABLE' ? 'bg-green-100 text-green-800' :
                    listing.status === 'CANCELLED' ? 'bg-red-100 text-red-800' :
                    'bg-charcoal-100 text-charcoal-700'
                  }`}>
                    {listing.status}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900 leading-tight">
                  {listing.title}
                </h1>
                <p className="text-xs text-charcoal-500">
                  Listed by <strong>{listing.donorOrg?.name}</strong> • {listing.pickupArea}, Jaipur
                </p>
              </div>

              <div className="text-right flex-shrink-0 bg-cream-100 px-4 py-2.5 rounded-2xl border border-charcoal-200">
                <span className="text-2xl sm:text-3xl font-extrabold text-forest-900">
                  {listing.quantityTotal}
                </span>
                <span className="text-xs text-charcoal-600 block uppercase font-bold">
                  {listing.unit}
                </span>
              </div>
            </div>

            {listing.description && (
              <div className="text-sm text-charcoal-700 leading-relaxed border-t border-charcoal-100 pt-4">
                {listing.description}
              </div>
            )}

            {/* Critical Timelines Card */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-cream-50 border border-charcoal-200 text-xs">
              <div>
                <span className="text-charcoal-500 block">Food Prepared At:</span>
                <span className="font-bold text-charcoal-900 text-sm">
                  {formatDateTime(listing.preparedAt)}
                </span>
              </div>
              <div>
                <span className="text-charcoal-500 block">Safe Collection Deadline:</span>
                <span className={`font-bold text-sm ${isExpired ? 'text-red-600' : 'text-amber-800'}`}>
                  {formatDateTime(listing.pickupDeadline)}
                </span>
                <span className="text-[11px] font-semibold text-amber-700 block mt-0.5">
                  {isExpired ? 'Deadline Passed' : `(${hoursLeft}h ${minsLeft}m remaining)`}
                </span>
              </div>
            </div>

            {/* Food Safety & Handling Details */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-bold text-charcoal-800 uppercase tracking-wider">
                Safety & Preservation Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-charcoal-50 border border-charcoal-200">
                  <span className="text-charcoal-500 block">Storage Condition:</span>
                  <span className="font-bold text-charcoal-900">{listing.storageCondition}</span>
                </div>
                <div className="p-3 rounded-xl bg-charcoal-50 border border-charcoal-200">
                  <span className="text-charcoal-500 block">Allergens Disclosed:</span>
                  <span className="font-bold text-charcoal-900">{listing.allergenNotes || 'None specified'}</span>
                </div>
                <div className="sm:col-span-2 p-3 rounded-xl bg-charcoal-50 border border-charcoal-200">
                  <span className="text-charcoal-500 block">Packaging Notes:</span>
                  <span className="font-bold text-charcoal-900">{listing.packagingNotes || 'Standard containers'}</span>
                </div>
              </div>
            </div>

            {/* Safety Declaration Attestation */}
            <div className="p-4 rounded-2xl bg-forest-50 border border-forest-200 text-xs text-forest-950 space-y-1">
              <div className="flex items-center space-x-2 font-bold text-forest-900">
                <CheckCircle2 className="w-4 h-4 text-forest-700" />
                <span>Mandatory Safety Declaration Confirmed</span>
              </div>
              <p className="text-[11px] text-forest-800">
                The donor verified hygienic preparation and temperature holding standards on{' '}
                {formatDateTime(listing.safetyDeclaredAt)}.
              </p>
            </div>
          </div>

          {/* Location & Map Section */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-charcoal-200 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-charcoal-800 uppercase tracking-wider flex items-center space-x-1.5">
              <MapPin className="w-4 h-4 text-forest-700" />
              <span>Collection Location</span>
            </h3>

            {listing.isApproximateLocation ? (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-start space-x-2">
                <Lock className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
                <div>
                  <strong>Approximate Location Protected: </strong>
                  Coordinates rounded to ~1 km for {listing.pickupArea}, Jaipur. Exact street address and coordinator contact phone are disclosed to the recipient organisation once the donation request is mutually accepted.
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-green-50 border border-green-300 text-xs text-green-950 space-y-1">
                <div className="font-bold flex items-center space-x-1.5 text-green-900">
                  <CheckCircle2 className="w-4 h-4 text-green-700" />
                  <span>Exact Address Revealed (Authorised View)</span>
                </div>
                <p className="font-semibold text-charcoal-900">{listing.pickupAddressLine}</p>
                {listing.pickupInstructions && (
                  <p className="text-[11px] text-charcoal-600">Instructions: {listing.pickupInstructions}</p>
                )}
              </div>
            )}

            <div className="h-64 w-full rounded-2xl overflow-hidden border border-charcoal-300 relative z-0">
              <MapContainer
                center={[listing.latitude, listing.longitude]}
                zoom={13}
                style={{ height: '100%', width: '100%' }}
                scrollWheelZoom={false}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={[listing.latitude, listing.longitude]} icon={defaultIcon} />
              </MapContainer>
            </div>
          </div>
        </div>

        {/* Right Column: Actions & Organisation Profile */}
        <div className="space-y-6">
          {/* Action Box */}
          <div className="bg-white p-6 rounded-3xl border border-charcoal-200 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-charcoal-900">Listing Actions</h3>

            {isOwner ? (
              <div className="space-y-3">
                <Link
                  to={`/donor/listings/${listing.id}/matches`}
                  className="w-full py-3 px-4 rounded-xl font-bold bg-forest-900 text-white hover:bg-forest-800 transition text-center block shadow-sm text-xs"
                >
                  View Matching Suggestions
                </Link>

                {listing.status === 'AVAILABLE' && (
                  <button
                    onClick={handleCancelListing}
                    disabled={cancelLoading}
                    className="w-full py-2.5 px-4 rounded-xl font-semibold bg-red-50 text-red-700 hover:bg-red-100 transition text-center text-xs border border-red-200"
                  >
                    {cancelLoading ? 'Cancelling...' : 'Cancel Listing'}
                  </button>
                )}
              </div>
            ) : isRecipient ? (
              <div className="space-y-3">
                {isVerifiedRecipient ? (
                  listing.status === 'AVAILABLE' ? (
                    <div>
                      {!requestModalOpen ? (
                        <button
                          onClick={() => setRequestModalOpen(true)}
                          className="w-full py-3 px-4 rounded-xl font-bold bg-accent-500 hover:bg-accent-600 text-forest-950 transition text-center block shadow-sm text-xs"
                        >
                          Request Surplus Allocation
                        </button>
                      ) : (
                        <form onSubmit={handleCreateRequest} className="space-y-3 p-4 bg-forest-50/60 rounded-2xl border border-forest-200 text-left">
                          <h5 className="font-bold text-xs text-forest-950 uppercase tracking-wider">
                            Request Allocation
                          </h5>

                          {requestError && (
                            <div className="p-2 rounded bg-red-100 text-red-800 text-[11px]">
                              {requestError}
                            </div>
                          )}

                          <div>
                            <label className="text-[11px] font-bold text-charcoal-700 block">
                              Portions Needed ({listing.unit})
                            </label>
                            <input
                              type="number"
                              required
                              min="1"
                              max={listing.quantityTotal}
                              value={requestQuantity}
                              onChange={(e) => setRequestQuantity(e.target.value)}
                              className="w-full p-2 border rounded-lg text-xs font-bold mt-0.5"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-charcoal-700 block">
                              Optional Notes / Distribution Target
                            </label>
                            <textarea
                              rows={2}
                              placeholder="e.g. For night shelter residents..."
                              value={requestNote}
                              onChange={(e) => setRequestNote(e.target.value)}
                              className="w-full p-2 border rounded-lg text-xs mt-0.5"
                            />
                          </div>

                          <label className="flex items-start space-x-2 text-[11px] text-charcoal-800 font-medium">
                            <input
                              type="checkbox"
                              checked={requestAckInspection}
                              onChange={(e) => setRequestAckInspection(e.target.checked)}
                              className="mt-0.5 h-3.5 w-3.5 text-forest-900 rounded border-charcoal-300"
                            />
                            <span>
                              I acknowledge that our organisation will inspect food safety at handover and may reject unfit items.
                            </span>
                          </label>

                          <div className="flex space-x-2 pt-1">
                            <button
                              type="submit"
                              disabled={requestSubmitting || !requestAckInspection}
                              className="flex-1 py-2 bg-forest-900 hover:bg-forest-800 disabled:opacity-50 text-white font-bold rounded-lg text-xs transition"
                            >
                              {requestSubmitting ? 'Submitting...' : 'Submit Request'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setRequestModalOpen(false)}
                              className="py-2 px-3 border border-charcoal-300 hover:bg-white text-charcoal-700 rounded-lg text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-charcoal-100 text-xs text-charcoal-600 text-center font-medium">
                      This listing is currently {listing.status.replace('_', ' ').toLowerCase()} and not accepting new requests.
                    </div>
                  )
                ) : (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    Your organisation verification is pending. You can request surplus once an admin verifies your account.
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 text-center">
                <p className="text-xs text-charcoal-600">
                  Are you a verified NGO or relief shelter in Jaipur?
                </p>
                <Link
                  to="/login"
                  className="w-full py-2.5 px-4 rounded-xl font-bold bg-forest-900 text-white hover:bg-forest-800 transition block text-xs"
                >
                  Sign In to Claim
                </Link>
              </div>
            )}
          </div>

          {/* Donor Organisation Card */}
          <div className="bg-white p-6 rounded-3xl border border-charcoal-200 shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-charcoal-500 uppercase tracking-wider">
              Donor Information
            </h4>
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-forest-100 text-forest-900 flex items-center justify-center font-bold">
                <Building className="w-5 h-5 text-forest-700" />
              </div>
              <div>
                <h5 className="font-bold text-sm text-charcoal-900">{listing.donorOrg?.name}</h5>
                <span className="text-[11px] text-charcoal-500 capitalize">
                  {listing.donorOrg?.type?.toLowerCase().replace('_', ' ')} • {listing.donorOrg?.area}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-charcoal-100 flex items-center justify-between text-xs text-charcoal-600">
              <span>Verification Status:</span>
              <span className="font-bold text-green-700">{listing.donorOrg?.verificationStatus}</span>
            </div>
          </div>

          {/* Food Safety Disclaimer (Persistent) */}
          <div className="p-4 rounded-2xl bg-charcoal-50 border border-charcoal-200 text-xs text-charcoal-600 space-y-1">
            <p className="font-bold text-charcoal-800">Food Safety Notice:</p>
            <p className="text-[11px] leading-relaxed">
              FoodBridge operates as an intermediary coordination platform and does not certify food safety. Donors declare safe preparation and storage; recipients verify food fitness upon pickup inspection.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
