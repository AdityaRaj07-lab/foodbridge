import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Clock,
  MapPin,
  CheckCircle2,
  XCircle,
  Truck,
  ShieldCheck,
  AlertTriangle,
  Star,
  User,
  Phone,
  FileText,
  Calendar,
} from 'lucide-react';

const STATUS_ORDER = ['REQUESTED', 'ACCEPTED', 'PICKUP_SCHEDULED', 'COLLECTED', 'DELIVERED'];

export default function RequestTrackingPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Form states
  const [declineReason, setDeclineReason] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [failReason, setFailReason] = useState('');
  const [reportType, setReportType] = useState('UNSAFE_FOOD');
  const [reportDesc, setReportDesc] = useState('');
  const [recipientAck, setRecipientAck] = useState(false);
  
  // Pickup form
  const [pickupForm, setPickupForm] = useState({
    windowStart: '',
    windowEnd: '',
    collectorType: 'RECIPIENT_STAFF',
    collectorName: '',
    collectorPhone: '',
    notes: '',
  });

  // Delivery form
  const [deliveryForm, setDeliveryForm] = useState({
    quantityReceived: '',
    note: '',
    inspectionAck: false,
  });

  // Feedback form
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  // Modals / active action panel
  const [activeAction, setActiveAction] = useState(null); // 'pickup', 'deliver', 'decline', 'cancel', 'fail', 'feedback'

  useEffect(() => {
    fetchRequest();
  }, [id]);

  const fetchRequest = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get(`/requests/${id}`);
      const data = res.data.data.request;
      setRequest(data);
      if (data.quantity) {
        setDeliveryForm((prev) => ({ ...prev, quantityReceived: data.quantity }));
      }
    } catch (err) {
      console.error('Failed to load request', err);
      setError(err.response?.data?.error?.message || 'Failed to load request details');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (actionFn, successMessage) => {
    try {
      setActionLoading(true);
      setError(null);
      await actionFn();
      setSuccessMsg(successMessage);
      setActiveAction(null);
      await fetchRequest();
    } catch (err) {
      console.error('Action error', err);
      setError(err.response?.data?.error?.message || 'Operation failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAccept = () => {
    handleAction(async () => {
      await api.post(`/requests/${id}/accept`, {
        recipientAckInspection: recipientAck,
      });
    }, 'Donation request accepted successfully');
  };

  const handleDecline = () => {
    handleAction(async () => {
      await api.post(`/requests/${id}/decline`, { reason: declineReason });
    }, 'Donation request declined');
  };

  const handleCancel = () => {
    handleAction(async () => {
      await api.post(`/requests/${id}/cancel`, { reason: cancelReason });
    }, 'Donation request cancelled');
  };

  const handleSchedulePickup = (e) => {
    e.preventDefault();
    handleAction(async () => {
      await api.put(`/requests/${id}/pickup`, {
        windowStart: new Date(pickupForm.windowStart).toISOString(),
        windowEnd: new Date(pickupForm.windowEnd).toISOString(),
        collectorType: pickupForm.collectorType,
        collectorName: pickupForm.collectorName,
        collectorPhone: pickupForm.collectorPhone || null,
        notes: pickupForm.notes || null,
      });
    }, 'Pickup schedule saved successfully');
  };

  const handleConfirmCollected = () => {
    handleAction(async () => {
      await api.post(`/requests/${id}/collected`, {
        notes: 'Handover verified and food collected by designated transport',
      });
    }, 'Surplus handover confirmed: Food collected');
  };

  const handleConfirmDelivered = (e) => {
    e.preventDefault();
    if (!deliveryForm.inspectionAck) {
      setError('You must confirm food safety inspection prior to accepting delivery');
      return;
    }
    handleAction(async () => {
      await api.post(`/requests/${id}/delivered`, {
        quantityReceived: Number(deliveryForm.quantityReceived),
        note: deliveryForm.note,
      });
    }, 'Safe delivery and inspected quantity recorded successfully!');
  };

  const handleReportFailed = () => {
    if (!failReason || failReason.trim().length < 3) {
      setError('A failure reason of at least 3 characters is mandatory');
      return;
    }
    handleAction(async () => {
      await api.post(`/requests/${id}/failed`, { reason: failReason });
    }, 'Donation recorded as failed');
  };

  const handleFileReport = () => {
    if (!reportDesc || reportDesc.trim().length < 5) {
      setError('A description of at least 5 characters is required for issue reporting');
      return;
    }
    handleAction(async () => {
      await api.post('/reports', {
        requestId: id,
        listingId: request.listingId,
        type: reportType,
        description: reportDesc,
      });
      setReportDesc('');
      setActiveAction(null);
    }, 'Issue report submitted to platform administrators for triage.');
  };

  const handleSubmitFeedback = (e) => {
    e.preventDefault();
    handleAction(async () => {
      await api.post(`/requests/${id}/feedback`, {
        rating: Number(rating),
        comment,
      });
    }, 'Thank you for your feedback!');
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-forest-900"></div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-charcoal-800">Donation Request Not Found</h2>
        <Link to="/" className="text-forest-900 underline mt-4 block text-sm">Return Home</Link>
      </div>
    );
  }

  const isDonor = user?.organisationId === request.listing?.donorOrgId;
  const isRecipient = user?.organisationId === request.recipientOrgId;
  const isAdmin = user?.role === 'ADMIN';

  const isTerminal = ['DELIVERED', 'DECLINED', 'CANCELLED', 'EXPIRED', 'FAILED'].includes(request.status);
  const hasFeedback = request.feedback && request.feedback.length > 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-6">
        <div>
          <div className="flex items-center space-x-2 text-xs text-charcoal-500 mb-1">
            <Link to={isDonor ? '/donor' : '/recipient'} className="hover:underline">Dashboard</Link>
            <span>/</span>
            <Link to={`/listings/${request.listingId}`} className="hover:underline">Listing</Link>
            <span>/</span>
            <span className="text-forest-900 font-semibold">Pickup Tracking</span>
          </div>
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl sm:text-3xl font-black text-forest-950">
              Donation Lifecycle
            </h1>
            <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
              request.status === 'DELIVERED'
                ? 'bg-green-100 text-green-800 border border-green-200'
                : request.status === 'FAILED' || request.status === 'CANCELLED' || request.status === 'DECLINED'
                ? 'bg-red-100 text-red-800 border border-red-200'
                : 'bg-forest-100 text-forest-800 border border-forest-200'
            }`}>
              {request.status.replace('_', ' ')}
            </span>
          </div>
          <p className="text-xs text-charcoal-500 mt-1">
            Request #{request.id.slice(0, 8)} • Initiated by {request.initiatedBy}
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to={`/listings/${request.listingId}`}
            className="px-4 py-2 border border-charcoal-300 hover:bg-charcoal-50 text-charcoal-800 rounded-xl text-xs font-bold transition"
          >
            View Food Listing
          </Link>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start space-x-3">
          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Action Failed</p>
            <p className="text-xs mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 text-sm flex items-start space-x-3">
          <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Success</p>
            <p className="text-xs mt-0.5">{successMsg}</p>
          </div>
        </div>
      )}

      {/* Interactive Visual Timeline (Section 6.3) */}
      <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm">
        <h3 className="text-sm font-black text-forest-950 uppercase tracking-wider mb-6">
          Handover Status & Accountability Timeline
        </h3>

        <div className="relative">
          {/* Horizontal line */}
          <div className="hidden sm:block absolute top-1/2 left-0 right-0 h-1 bg-charcoal-200 -translate-y-1/2 z-0" />

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 relative z-10">
            {STATUS_ORDER.map((stepStatus, idx) => {
              const historyItem = request.history?.find((h) => h.toStatus === stepStatus);
              const isPast = historyItem !== undefined;
              const isCurrent = request.status === stepStatus;

              return (
                <div key={stepStatus} className="flex flex-col items-center text-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm border-2 transition ${
                      isCurrent
                        ? 'bg-forest-900 border-forest-900 text-white ring-4 ring-forest-100 shadow-md'
                        : isPast
                        ? 'bg-green-600 border-green-600 text-white'
                        : 'bg-white border-charcoal-300 text-charcoal-400'
                    }`}
                  >
                    {isPast ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                  </div>
                  <span className={`text-xs font-bold mt-2 ${isCurrent ? 'text-forest-900 font-extrabold' : isPast ? 'text-charcoal-800' : 'text-charcoal-400'}`}>
                    {stepStatus.replace('_', ' ')}
                  </span>
                  {historyItem && (
                    <span className="text-[10px] text-charcoal-500 mt-0.5">
                      {new Date(historyItem.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Failure / Cancellation Alert */}
        {['FAILED', 'CANCELLED', 'DECLINED', 'EXPIRED'].includes(request.status) && (
          <div className="mt-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <XCircle className="w-5 h-5 text-red-600" />
              <div>
                <span className="font-bold">Request Terminated as {request.status}</span>
                {request.failureReason && <span className="block text-red-700 mt-0.5">Reason: {request.failureReason}</span>}
              </div>
            </div>
            <span className="px-2 py-1 rounded bg-red-200 text-red-900 font-bold uppercase text-[10px]">
              Holds Released
            </span>
          </div>
        )}
      </div>

      {/* Main Content: Details + Contextual Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Details & Accountability Cards */}
        <div className="lg:col-span-2 space-y-6">
          {/* Surplus Info Card */}
          <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-bold text-forest-700 uppercase tracking-wider block">Food Surplus Item</span>
                <h3 className="text-xl font-bold text-forest-950 mt-1">{request.listing?.title}</h3>
                <span className="text-xs text-charcoal-500">{request.listing?.category?.name}</span>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-charcoal-500 block uppercase">Quantity Held</span>
                <span className="text-2xl font-black text-forest-900">
                  {request.quantity} <span className="text-sm font-semibold">{request.listing?.unit}</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t text-xs">
              <div>
                <span className="text-charcoal-500 block">Storage Condition</span>
                <span className="font-bold text-charcoal-800">{request.listing?.storageCondition}</span>
              </div>
              <div>
                <span className="text-charcoal-500 block">Dietary Flag</span>
                <span className="font-bold text-charcoal-800">{request.listing?.isVegetarian ? 'Vegetarian' : 'Non-Vegetarian'}</span>
              </div>
              <div>
                <span className="text-charcoal-500 block">Pickup Deadline</span>
                <span className="font-bold text-charcoal-800">
                  {request.listing?.pickupDeadline ? new Date(request.listing.pickupDeadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Privacy & Location Card (Section 6.6 Privacy Rules) */}
          <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm space-y-4">
            <div className="flex items-center space-x-2">
              <MapPin className="w-5 h-5 text-forest-900" />
              <h4 className="font-bold text-forest-950 text-sm">Pickup Location & Contact Information</h4>
            </div>

            {request.listing?.isApproximateLocation ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed space-y-2">
                <div className="flex items-center space-x-2 font-bold text-amber-950">
                  <ShieldCheck className="w-4 h-4 text-amber-700" />
                  <span>Privacy Shield Active (Approximate Location ~1 km)</span>
                </div>
                <p>
                  Area: <strong>{request.listing?.pickupArea}</strong> (~26.91, 75.80).
                  Exact address line and donor phone number are confidential and will be automatically released upon mutual acceptance of this donation request (Privacy Policy Section 6.6).
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-green-950 text-xs space-y-3">
                <div className="flex items-center space-x-2 font-bold text-green-900">
                  <CheckCircle2 className="w-4 h-4 text-green-700" />
                  <span>Exact Pickup Location Released</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-green-800 font-semibold block">Full Address:</span>
                    <span className="font-bold">{request.listing?.pickupAddressLine}, {request.listing?.pickupArea}</span>
                  </div>
                  <div>
                    <span className="text-green-800 font-semibold block">Donor Contact Phone:</span>
                    <span className="font-bold flex items-center space-x-1 mt-0.5">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{request.listing?.donorOrg?.contactPhone || 'Available in profile'}</span>
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Pickup Schedule Card (if exists) */}
          {request.pickup && (
            <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm space-y-3">
              <div className="flex items-center space-x-2">
                <Truck className="w-5 h-5 text-forest-900" />
                <h4 className="font-bold text-forest-950 text-sm">Designated Pickup Details</h4>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-charcoal-500 block">Collector Name</span>
                  <span className="font-bold text-charcoal-800">{request.pickup.collectorName}</span>
                </div>
                <div>
                  <span className="text-charcoal-500 block">Collector Type</span>
                  <span className="font-bold text-charcoal-800">{request.pickup.collectorType}</span>
                </div>
                <div>
                  <span className="text-charcoal-500 block">Collector Contact</span>
                  <span className="font-bold text-charcoal-800">{request.pickup.collectorPhone || 'N/A'}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-charcoal-500 block">Pickup Window</span>
                  <span className="font-bold text-charcoal-800">
                    {new Date(request.pickup.windowStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(request.pickup.windowEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Collection & Delivery Record Card (if exists) */}
          {request.collection && (
            <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm space-y-3">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-green-700" />
                <h4 className="font-bold text-forest-950 text-sm">Two-Sided Handover Record</h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-charcoal-500 block">Donor Handover Timestamp:</span>
                  <span className="font-bold text-charcoal-800">
                    {request.collection.collectedAt ? new Date(request.collection.collectedAt).toLocaleString() : 'Pending'}
                  </span>
                </div>
                <div>
                  <span className="text-charcoal-500 block">Recipient Received Timestamp:</span>
                  <span className="font-bold text-charcoal-800">
                    {request.collection.deliveredAt ? new Date(request.collection.deliveredAt).toLocaleString() : 'Pending'}
                  </span>
                </div>
                {request.collection.quantityReceived && (
                  <div>
                    <span className="text-charcoal-500 block">Inspected Quantity Received:</span>
                    <span className="text-sm font-black text-forest-900">
                      {request.collection.quantityReceived} {request.listing?.unit}
                    </span>
                  </div>
                )}
                {request.collection.outcomeNote && (
                  <div className="col-span-2">
                    <span className="text-charcoal-500 block">Inspection Note:</span>
                    <p className="italic text-charcoal-700 mt-0.5">{request.collection.outcomeNote}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Contextual Action Panels */}
        <div className="space-y-6">
          {/* Action Panel for Pending Request Accept / Decline */}
          {request.status === 'REQUESTED' && (
            <div className="bg-white p-6 rounded-2xl border border-forest-200 shadow-sm space-y-4">
              <h4 className="font-bold text-forest-950 text-base">
                {request.initiatedBy === 'RECIPIENT'
                  ? isDonor ? 'Action Required: Review Recipient Request' : 'Awaiting Donor Confirmation'
                  : isRecipient ? 'Action Required: Review Donor Offer' : 'Awaiting Recipient Confirmation'}
              </h4>

              {/* Donor accepts recipient request */}
              {isDonor && request.initiatedBy === 'RECIPIENT' && (
                <div className="space-y-3">
                  <p className="text-xs text-charcoal-600">
                    The recipient organisation has requested this surplus portion. Accepting will confirm the hold and release exact pickup coordinates.
                  </p>
                  <button
                    onClick={handleAccept}
                    disabled={actionLoading}
                    className="w-full py-3 bg-forest-900 hover:bg-forest-800 text-white font-bold rounded-xl text-sm transition shadow-sm"
                  >
                    {actionLoading ? 'Processing...' : 'Accept Request'}
                  </button>
                  <button
                    onClick={() => setActiveAction(activeAction === 'decline' ? null : 'decline')}
                    className="w-full py-2 border border-red-300 text-red-700 hover:bg-red-50 font-semibold rounded-xl text-xs transition"
                  >
                    Decline Request
                  </button>
                </div>
              )}

              {/* Recipient accepts donor offer */}
              {isRecipient && request.initiatedBy === 'DONOR' && (
                <div className="space-y-3">
                  <p className="text-xs text-charcoal-600">
                    You have received an allocation offer. Please accept with food safety inspection acknowledgement.
                  </p>
                  <label className="flex items-start space-x-2 text-xs text-charcoal-800 font-medium">
                    <input
                      type="checkbox"
                      checked={recipientAck}
                      onChange={(e) => setRecipientAck(e.target.checked)}
                      className="mt-0.5 h-4 w-4 text-forest-900 rounded border-charcoal-300"
                    />
                    <span>
                      I acknowledge that our organisation will inspect food safety at handover and may reject unfit food.
                    </span>
                  </label>
                  <button
                    onClick={handleAccept}
                    disabled={actionLoading || !recipientAck}
                    className="w-full py-3 bg-forest-900 hover:bg-forest-800 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition shadow-sm"
                  >
                    {actionLoading ? 'Processing...' : 'Accept Offer'}
                  </button>
                  <button
                    onClick={() => setActiveAction(activeAction === 'decline' ? null : 'decline')}
                    className="w-full py-2 border border-red-300 text-red-700 hover:bg-red-50 font-semibold rounded-xl text-xs transition"
                  >
                    Decline Offer
                  </button>
                </div>
              )}

              {/* Decline Input Section */}
              {activeAction === 'decline' && (
                <div className="pt-3 border-t space-y-2">
                  <label className="text-xs font-bold text-charcoal-700 block">Decline Reason (Optional)</label>
                  <textarea
                    rows={2}
                    value={declineReason}
                    onChange={(e) => setDeclineReason(e.target.value)}
                    placeholder="Provide reason for declining..."
                    className="w-full p-2 border rounded-lg text-xs"
                  />
                  <button
                    onClick={handleDecline}
                    disabled={actionLoading}
                    className="w-full py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-xs transition"
                  >
                    Confirm Decline
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Action Panel for ACCEPTED: Schedule Pickup */}
          {request.status === 'ACCEPTED' && (
            <div className="bg-white p-6 rounded-2xl border border-forest-200 shadow-sm space-y-4">
              <div className="flex items-center space-x-2">
                <Truck className="w-5 h-5 text-forest-900" />
                <h4 className="font-bold text-forest-950 text-sm">Schedule Pickup Window</h4>
              </div>
              <p className="text-xs text-charcoal-600">
                Designate the collector and vehicle arrival time within the safe collection deadline.
              </p>

              <form onSubmit={handleSchedulePickup} className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-charcoal-700 block">Window Start</label>
                  <input
                    type="datetime-local"
                    required
                    value={pickupForm.windowStart}
                    onChange={(e) => setPickupForm({ ...pickupForm, windowStart: e.target.value })}
                    className="w-full p-2 border rounded-lg text-xs mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-charcoal-700 block">Window End (Before Deadline)</label>
                  <input
                    type="datetime-local"
                    required
                    value={pickupForm.windowEnd}
                    onChange={(e) => setPickupForm({ ...pickupForm, windowEnd: e.target.value })}
                    className="w-full p-2 border rounded-lg text-xs mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-charcoal-700 block">Collector Role</label>
                  <select
                    value={pickupForm.collectorType}
                    onChange={(e) => setPickupForm({ ...pickupForm, collectorType: e.target.value })}
                    className="w-full p-2 border rounded-lg text-xs mt-1"
                  >
                    <option value="RECIPIENT_STAFF">Recipient Staff</option>
                    <option value="VOLUNTEER">Volunteer</option>
                    <option value="OTHER">Other Designated Collector</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-charcoal-700 block">Collector Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Full name of driver/collector"
                    value={pickupForm.collectorName}
                    onChange={(e) => setPickupForm({ ...pickupForm, collectorName: e.target.value })}
                    className="w-full p-2 border rounded-lg text-xs mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-charcoal-700 block">Collector Phone (Optional)</label>
                  <input
                    type="tel"
                    placeholder="10-digit mobile number"
                    value={pickupForm.collectorPhone}
                    onChange={(e) => setPickupForm({ ...pickupForm, collectorPhone: e.target.value })}
                    className="w-full p-2 border rounded-lg text-xs mt-1"
                  />
                </div>

                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full py-3 bg-forest-900 hover:bg-forest-800 text-white font-bold rounded-xl text-xs transition shadow-sm mt-2"
                >
                  {actionLoading ? 'Scheduling...' : 'Confirm Pickup Window'}
                </button>
              </form>
            </div>
          )}

          {/* Action Panel for PICKUP_SCHEDULED: Donor Confirms Handover */}
          {request.status === 'PICKUP_SCHEDULED' && (
            <div className="bg-white p-6 rounded-2xl border border-forest-200 shadow-sm space-y-4">
              <h4 className="font-bold text-forest-950 text-sm">Surplus Handover</h4>
              {isDonor ? (
                <div className="space-y-3">
                  <p className="text-xs text-charcoal-600">
                    When the designated collector arrives and loads the food surplus, confirm collection handover to mark food as in-transit.
                  </p>
                  <button
                    onClick={handleConfirmCollected}
                    disabled={actionLoading}
                    className="w-full py-3 bg-forest-900 hover:bg-forest-800 text-white font-bold rounded-xl text-xs transition shadow-sm"
                  >
                    {actionLoading ? 'Confirming...' : 'Confirm Food Collected (Handover Complete)'}
                  </button>
                </div>
              ) : (
                <p className="text-xs text-charcoal-600">
                  Pickup scheduled. Awaiting donor confirmation that food has left premises.
                </p>
              )}
            </div>
          )}

          {/* Action Panel for COLLECTED: Recipient Confirms Delivery & Inspects Quantity */}
          {request.status === 'COLLECTED' && (
            <div className="bg-white p-6 rounded-2xl border border-forest-200 shadow-sm space-y-4">
              <h4 className="font-bold text-forest-950 text-sm">Receipt & Inspection Verification</h4>
              {isRecipient ? (
                <form onSubmit={handleConfirmDelivered} className="space-y-3">
                  <p className="text-xs text-charcoal-600">
                    Recipient confirmation completes the handover accountability cycle. Inspect all items for sensory condition and temperature before accepting.
                  </p>

                  <div>
                    <label className="text-xs font-bold text-charcoal-700 block">
                      Actual Quantity Received ({request.listing?.unit})
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="0.01"
                      value={deliveryForm.quantityReceived}
                      onChange={(e) => setDeliveryForm({ ...deliveryForm, quantityReceived: e.target.value })}
                      className="w-full p-2 border rounded-lg text-sm font-bold mt-1"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-charcoal-700 block">Inspection Note (Optional)</label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Received hot, intact packaging, verified temperature..."
                      value={deliveryForm.note}
                      onChange={(e) => setDeliveryForm({ ...deliveryForm, note: e.target.value })}
                      className="w-full p-2 border rounded-lg text-xs mt-1"
                    />
                  </div>

                  <label className="flex items-start space-x-2 text-xs text-charcoal-800 font-medium">
                    <input
                      type="checkbox"
                      checked={deliveryForm.inspectionAck}
                      onChange={(e) => setDeliveryForm({ ...deliveryForm, inspectionAck: e.target.checked })}
                      className="mt-0.5 h-4 w-4 text-forest-900 rounded border-charcoal-300"
                    />
                    <span>
                      I confirm that food was physically inspected and accepted for human consumption.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={actionLoading || !deliveryForm.inspectionAck}
                    className="w-full py-3 bg-forest-900 hover:bg-forest-800 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition shadow-sm"
                  >
                    {actionLoading ? 'Submitting...' : 'Confirm Delivery (Mark Completed)'}
                  </button>
                </form>
              ) : (
                <p className="text-xs text-charcoal-600">
                  Food is in-transit. Awaiting recipient delivery confirmation and inspection report.
                </p>
              )}
            </div>
          )}

          {/* Feedback Card (when DELIVERED or FAILED) */}
          {(request.status === 'DELIVERED' || request.status === 'FAILED') && (
            <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm space-y-4">
              <div className="flex items-center space-x-2">
                <Star className="w-5 h-5 text-accent-500 fill-accent-500" />
                <h4 className="font-bold text-forest-950 text-sm">Participant Feedback</h4>
              </div>

              {hasFeedback ? (
                <div className="space-y-3">
                  {request.feedback.map((fb) => (
                    <div key={fb.id} className="p-3 bg-charcoal-50 rounded-xl text-xs space-y-1">
                      <div className="flex items-center space-x-1 text-accent-500">
                        {Array.from({ length: fb.rating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-accent-500" />
                        ))}
                        <span className="font-bold text-charcoal-800 ml-1">({fb.rating}/5)</span>
                      </div>
                      {fb.comment && <p className="italic text-charcoal-700">{fb.comment}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <form onSubmit={handleSubmitFeedback} className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-charcoal-700 block">Rating (1 to 5 Stars)</label>
                    <div className="flex items-center space-x-2 mt-1">
                      {[1, 2, 3, 4, 5].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setRating(val)}
                          className={`p-1.5 rounded-lg border text-xs font-bold ${
                            rating >= val
                              ? 'bg-accent-500 text-white border-accent-600'
                              : 'bg-charcoal-50 text-charcoal-600 border-charcoal-200'
                          }`}
                        >
                          ★ {val}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-charcoal-700 block">Comment (Optional)</label>
                    <textarea
                      rows={2}
                      placeholder="Share your experience with this handover..."
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      className="w-full p-2 border rounded-lg text-xs mt-1"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="w-full py-2.5 bg-forest-900 hover:bg-forest-800 text-white font-bold rounded-xl text-xs transition"
                  >
                    Submit Feedback
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Cancellation / Failure Action Button (if not terminal) */}
          {!isTerminal && (
            <div className="p-4 rounded-xl border border-charcoal-200 bg-charcoal-50 space-y-2">
              <span className="text-xs font-bold text-charcoal-700 block">Exceptions & Issue Reporting</span>
              <div className="flex space-x-2">
                <button
                  onClick={() => setActiveAction(activeAction === 'cancel' ? null : 'cancel')}
                  className="flex-1 py-1.5 px-3 border border-charcoal-300 hover:bg-white text-charcoal-700 font-semibold rounded-lg text-xs transition"
                >
                  Cancel Request
                </button>
                <button
                  onClick={() => setActiveAction(activeAction === 'fail' ? null : 'fail')}
                  className="flex-1 py-1.5 px-3 border border-red-300 hover:bg-red-50 text-red-700 font-semibold rounded-lg text-xs transition"
                >
                  Mark Failed
                </button>
                <button
                  onClick={() => setActiveAction(activeAction === 'report' ? null : 'report')}
                  className="flex-1 py-1.5 px-3 border border-amber-300 hover:bg-amber-50 text-amber-800 font-semibold rounded-lg text-xs transition"
                >
                  Report Issue
                </button>
              </div>

              {activeAction === 'cancel' && (
                <div className="pt-2 space-y-2">
                  <input
                    type="text"
                    placeholder="Reason for cancellation..."
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="w-full p-2 border rounded-lg text-xs"
                  />
                  <button
                    onClick={handleCancel}
                    disabled={actionLoading}
                    className="w-full py-1.5 bg-charcoal-800 text-white font-bold rounded-lg text-xs"
                  >
                    Confirm Cancellation
                  </button>
                </div>
              )}

              {activeAction === 'fail' && (
                <div className="pt-2 space-y-2">
                  <input
                    type="text"
                    placeholder="Mandatory failure reason (e.g. no show, spoiled)..."
                    value={failReason}
                    onChange={(e) => setFailReason(e.target.value)}
                    className="w-full p-2 border rounded-lg text-xs"
                  />
                  <button
                    onClick={handleReportFailed}
                    disabled={actionLoading}
                    className="w-full py-1.5 bg-red-600 text-white font-bold rounded-lg text-xs"
                  >
                    Confirm Failure
                  </button>
                </div>
              )}

              {activeAction === 'report' && (
                <div className="pt-2 space-y-2">
                  <label className="text-[11px] font-bold text-charcoal-700 block">Report Type</label>
                  <select
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value)}
                    className="w-full p-2 border rounded-lg text-xs bg-white"
                  >
                    <option value="UNSAFE_FOOD">Unsafe Food / Temperature Issue</option>
                    <option value="NO_SHOW">No Show at Handover</option>
                    <option value="QUANTITY_MISMATCH">Quantity Mismatch</option>
                    <option value="MISLEADING_LISTING">Misleading Listing Description</option>
                    <option value="OTHER">Other Platform Issue</option>
                  </select>
                  <textarea
                    rows={2}
                    placeholder="Describe the issue in detail for platform administrator review..."
                    value={reportDesc}
                    onChange={(e) => setReportDesc(e.target.value)}
                    className="w-full p-2 border rounded-lg text-xs"
                  />
                  <button
                    onClick={handleFileReport}
                    disabled={actionLoading}
                    className="w-full py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-xs"
                  >
                    Submit Issue Report to Admin
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Persistent Safety Disclaimer */}
      <footer className="text-center text-xs text-charcoal-500 pt-6 border-t border-charcoal-200">
        FoodBridge does not certify food safety. All surplus food transfers are subject to recipient inspection at handover.
      </footer>
    </div>
  );
}
