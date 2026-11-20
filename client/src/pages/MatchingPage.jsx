import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function MatchingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [listing, setListing] = useState(null);
  const [matchData, setMatchData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [computing, setComputing] = useState(false);
  const [submittingOffers, setSubmittingOffers] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Editable offer selections: { [recipientOrgId]: { selected: boolean, quantity: number } }
  const [offerSelection, setOfferSelection] = useState({});
  const [expandedMatchId, setExpandedMatchId] = useState(null);

  useEffect(() => {
    fetchListingAndMatches();
  }, [id]);

  const fetchListingAndMatches = async () => {
    try {
      setLoading(true);
      setError(null);

      // 1. Fetch listing details
      const listingRes = await api.get(`/listings/${id}`);
      const fetchedListing = listingRes.data.data.listing;
      setListing(fetchedListing);

      // 2. Fetch or compute matches
      const matchRes = await api.get(`/listings/${id}/matches`);
      const data = matchRes.data;
      setMatchData(data);

      // Initialize offer selection from proposed plan
      initializeSelections(data.plan, data.matches);
    } catch (err) {
      console.error('Error fetching matching data:', err);
      setError(err.response?.data?.error?.message || 'Failed to load matching suggestions');
    } finally {
      setLoading(false);
    }
  };

  const recomputeMatches = async () => {
    try {
      setComputing(true);
      setError(null);
      setSuccessMessage(null);

      const res = await api.post(`/listings/${id}/matches`);
      const data = res.data;
      setMatchData(data);
      initializeSelections(data.plan, data.matches);
    } catch (err) {
      console.error('Error computing matches:', err);
      setError(err.response?.data?.error?.message || 'Failed to recompute matches');
    } finally {
      setComputing(false);
    }
  };

  const initializeSelections = (plan, matches) => {
    const initial = {};
    // By default, select recipients included in the proposed greedy plan
    matches?.forEach((m) => {
      if (m.eligible) {
        const inPlan = plan?.find((p) => p.recipientOrgId === m.recipientOrgId);
        initial[m.recipientOrgId] = {
          selected: Boolean(inPlan && inPlan.suggestedQty > 0),
          quantity: inPlan ? inPlan.suggestedQty : Math.min(m.remainingCapacity, 1),
          maxCapacity: m.remainingCapacity,
          name: m.name,
        };
      }
    });
    setOfferSelection(initial);
  };

  const handleToggleSelect = (recipientOrgId) => {
    setOfferSelection((prev) => ({
      ...prev,
      [recipientOrgId]: {
        ...prev[recipientOrgId],
        selected: !prev[recipientOrgId]?.selected,
      },
    }));
  };

  const handleQuantityChange = (recipientOrgId, value) => {
    const num = Math.max(1, Math.min(prevMax(recipientOrgId), Number(value) || 1));
    setOfferSelection((prev) => ({
      ...prev,
      [recipientOrgId]: {
        ...prev[recipientOrgId],
        quantity: num,
      },
    }));
  };

  const prevMax = (recipientOrgId) => {
    return offerSelection[recipientOrgId]?.maxCapacity || 9999;
  };

  const totalOfferedQuantity = Object.values(offerSelection)
    .filter((o) => o.selected)
    .reduce((sum, o) => sum + (Number(o.quantity) || 0), 0);

  const handleSendOffers = async () => {
    const selectedOffers = Object.entries(offerSelection)
      .filter(([_, opt]) => opt.selected && opt.quantity > 0)
      .map(([recipientOrgId, opt]) => ({
        recipientOrgId,
        quantity: Number(opt.quantity),
      }));

    if (selectedOffers.length === 0) {
      setError('Please select at least one recipient organisation to offer surplus to');
      return;
    }

    try {
      setSubmittingOffers(true);
      setError(null);

      const res = await api.post(`/listings/${id}/offers`, { offers: selectedOffers });
      setSuccessMessage(`Successfully sent ${res.data.offers.length} donation offers! Recipients have 30 minutes to accept.`);
      
      // Refresh listing & matches
      setTimeout(() => {
        fetchListingAndMatches();
      }, 1500);
    } catch (err) {
      console.error('Error sending offers:', err);
      setError(err.response?.data?.error?.message || 'Failed to dispatch donation offers');
    } finally {
      setSubmittingOffers(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 flex justify-center items-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-forest-900"></div>
      </div>
    );
  }

  const eligibleMatches = matchData?.matches?.filter((m) => m.eligible) || [];
  const ineligibleMatches = matchData?.matches?.filter((m) => !m.eligible) || [];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Top Breadcrumb & Title */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b pb-6">
        <div>
          <div className="flex items-center space-x-2 text-xs text-charcoal-500 mb-1">
            <Link to="/donor" className="hover:underline">Dashboard</Link>
            <span>/</span>
            <Link to={`/listings/${id}`} className="hover:underline">Listing Detail</Link>
            <span>/</span>
            <span className="text-forest-900 font-semibold">Matching Engine</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-forest-900">
            Intelligent Matching & Split Allocation
          </h1>
          <p className="text-sm text-charcoal-600 mt-1">
            Explainable, rule-based pantry recommendation for "{listing?.title}"
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={recomputeMatches}
            disabled={computing}
            className="px-4 py-2 border border-forest-900 text-forest-900 hover:bg-forest-50 font-semibold rounded-lg text-sm transition shadow-sm flex items-center space-x-2"
          >
            {computing ? (
              <>
                <span className="animate-spin h-4 w-4 border-2 border-forest-900 border-t-transparent rounded-full" />
                <span>Recomputing...</span>
              </>
            ) : (
              <>
                <span>🔄 Re-run Matching</span>
              </>
            )}
          </button>
          <Link
            to={`/listings/${id}`}
            className="px-4 py-2 bg-charcoal-100 hover:bg-charcoal-200 text-charcoal-800 font-semibold rounded-lg text-sm transition"
          >
            Back to Listing
          </Link>
        </div>
      </div>

      {/* Notifications / Alerts */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start space-x-3">
          <span className="text-lg">⚠️</span>
          <div>
            <p className="font-bold">Matching Action Blocked</p>
            <p>{error}</p>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 text-sm flex items-start space-x-3">
          <span className="text-lg">✅</span>
          <div>
            <p className="font-bold">Offers Dispatched</p>
            <p>{successMessage}</p>
          </div>
        </div>
      )}

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-charcoal-200 shadow-sm">
          <span className="text-xs font-bold text-charcoal-500 uppercase tracking-wider block">Total Surplus</span>
          <span className="text-2xl font-black text-forest-900 mt-1 block">
            {listing?.quantityTotal} <span className="text-sm font-semibold text-charcoal-600">{listing?.unit}</span>
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-charcoal-200 shadow-sm">
          <span className="text-xs font-bold text-charcoal-500 uppercase tracking-wider block">Unallocated Available</span>
          <span className="text-2xl font-black text-accent-600 mt-1 block">
            {matchData?.unallocatedQuantity ?? listing?.quantityTotal}{' '}
            <span className="text-sm font-semibold text-charcoal-600">{listing?.unit}</span>
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-charcoal-200 shadow-sm">
          <span className="text-xs font-bold text-charcoal-500 uppercase tracking-wider block">Eligible Recipients</span>
          <span className="text-2xl font-black text-forest-900 mt-1 block">
            {eligibleMatches.length}{' '}
            <span className="text-xs font-medium text-charcoal-500">({ineligibleMatches.length} excluded)</span>
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-charcoal-200 shadow-sm">
          <span className="text-xs font-bold text-charcoal-500 uppercase tracking-wider block">Proposed Allocation</span>
          <span className="text-2xl font-black text-forest-800 mt-1 block">
            {matchData?.totalAllocated ?? 0}{' '}
            <span className="text-sm font-semibold text-charcoal-600">{listing?.unit}</span>
          </span>
        </div>
      </div>

      {/* Proposed Split Plan (Lowrey & Boyer 2024 [R7]) */}
      <div className="bg-forest-50/60 border border-forest-200 rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xl">📋</span>
              <h2 className="text-lg font-bold text-forest-950">Recommended Split Plan</h2>
              <span className="px-2 py-0.5 text-xs font-bold bg-forest-200 text-forest-900 rounded-full">
                Multi-Pantry Recovery
              </span>
            </div>
            <p className="text-xs text-charcoal-600 mt-1">
              Grounded in Lowrey & Boyer 2024 [R7]. Split large surpluses across nearby pantries without exceeding daily capacities.
            </p>
          </div>

          <div className="text-right">
            <span className="text-xs text-charcoal-500 block">Total Selected for Offer:</span>
            <span className={`text-xl font-black ${totalOfferedQuantity > (matchData?.unallocatedQuantity || 0) ? 'text-red-600' : 'text-forest-900'}`}>
              {totalOfferedQuantity} / {matchData?.unallocatedQuantity || 0} {listing?.unit}
            </span>
          </div>
        </div>

        {matchData?.plan?.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {matchData.plan.map((item, idx) => (
              <div
                key={item.recipientOrgId}
                className="bg-white p-4 rounded-xl border border-forest-200 shadow-sm flex items-center justify-between"
              >
                <div>
                  <span className="text-xs font-bold text-forest-700 block">#{idx + 1} Suggested Recipient</span>
                  <h4 className="font-bold text-forest-950 text-sm">{item.name}</h4>
                  <span className="text-xs text-charcoal-500">
                    Allocating: <strong className="text-forest-900">{item.suggestedQty} {listing?.unit}</strong>
                  </span>
                </div>
                <div className="text-2xl">🤝</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white p-4 rounded-xl border border-dashed border-charcoal-300 text-center text-sm text-charcoal-600">
            No recipients could be safely allocated with the current parameters or all remaining surplus is already committed.
          </div>
        )}
      </div>

      {/* Eligible Recipients Table */}
      <div className="bg-white border border-charcoal-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-charcoal-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-lg text-forest-950">Ranked Matching Candidates</h3>
            <p className="text-xs text-charcoal-600 mt-0.5">
              Select recipients and review the transparent 5-factor compatibility scores.
            </p>
          </div>

          <button
            onClick={handleSendOffers}
            disabled={submittingOffers || totalOfferedQuantity <= 0 || totalOfferedQuantity > (matchData?.unallocatedQuantity || 0)}
            className="px-5 py-2.5 bg-forest-900 hover:bg-forest-800 disabled:opacity-50 text-white font-bold rounded-xl text-sm transition shadow-sm"
          >
            {submittingOffers ? 'Dispatching Offers...' : `Send Offers to Selected (${totalOfferedQuantity} ${listing?.unit})`}
          </button>
        </div>

        {eligibleMatches.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-charcoal-800">
              <thead className="bg-charcoal-50 text-xs font-bold text-charcoal-500 uppercase tracking-wider border-b">
                <tr>
                  <th className="py-3 px-4">Offer</th>
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Organisation</th>
                  <th className="py-3 px-4">Distance / Travel</th>
                  <th className="py-3 px-4">Remaining Cap</th>
                  <th className="py-3 px-4">Compatibility Score</th>
                  <th className="py-3 px-4">Offer Quantity</th>
                  <th className="py-3 px-4">Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal-100">
                {eligibleMatches.map((match) => {
                  const sel = offerSelection[match.recipientOrgId] || { selected: false, quantity: 0 };
                  const isExpanded = expandedMatchId === match.recipientOrgId;

                  return (
                    <React.Fragment key={match.recipientOrgId}>
                      <tr className={`hover:bg-forest-50/30 transition ${sel.selected ? 'bg-forest-50/50' : ''}`}>
                        <td className="py-3 px-4">
                          <input
                            type="checkbox"
                            checked={Boolean(sel.selected)}
                            onChange={() => handleToggleSelect(match.recipientOrgId)}
                            className="h-4 w-4 text-forest-900 rounded border-charcoal-300 focus:ring-forest-500"
                          />
                        </td>
                        <td className="py-3 px-4 font-black text-forest-900">
                          #{match.rank}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-forest-950">{match.name}</div>
                          <div className="text-xs text-charcoal-500">{match.area}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold">{match.distanceKm} km</span>
                          <span className="text-xs text-charcoal-500 block">~{match.travelMinutes} mins ETA</span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-charcoal-700">
                          {match.remainingCapacity} {listing?.unit}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-extrabold bg-forest-100 text-forest-800 border border-forest-200">
                            ⭐ {(match.score * 100).toFixed(1)}% ({match.score})
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-1">
                            <input
                              type="number"
                              min="1"
                              max={match.remainingCapacity}
                              value={sel.quantity}
                              onChange={(e) => handleQuantityChange(match.recipientOrgId, e.target.value)}
                              disabled={!sel.selected}
                              className="w-20 px-2 py-1 text-sm border rounded-lg focus:ring-1 focus:ring-forest-900 disabled:bg-charcoal-100 font-bold"
                            />
                            <span className="text-xs text-charcoal-500">{listing?.unit}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => setExpandedMatchId(isExpanded ? null : match.recipientOrgId)}
                            className="text-xs text-forest-900 hover:underline font-semibold"
                          >
                            {isExpanded ? 'Hide Factors ▲' : 'View Breakdown ▼'}
                          </button>
                        </td>
                      </tr>

                      {/* Expandable Score Breakdown (Shi et al. 2020 [R1]) */}
                      {isExpanded && match.components && (
                        <tr className="bg-forest-50/80">
                          <td colSpan={8} className="p-4 border-b">
                            <div className="bg-white rounded-xl p-4 border border-forest-200 shadow-inner">
                              <h5 className="text-xs font-bold text-forest-900 uppercase tracking-wider mb-2">
                                Factor Contribution Breakdown (Sum = {match.score})
                              </h5>
                              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                                <div className="p-2 bg-charcoal-50 rounded-lg">
                                  <span className="text-charcoal-500 block">Proximity (w=0.30)</span>
                                  <strong className="text-forest-900 text-sm">
                                    {(match.components.proximity.value * 100).toFixed(0)}%
                                  </strong>
                                  <span className="text-[10px] text-charcoal-500 block">+{match.components.proximity.contribution}</span>
                                </div>

                                <div className="p-2 bg-charcoal-50 rounded-lg">
                                  <span className="text-charcoal-500 block">Quantity Fit (w=0.25)</span>
                                  <strong className="text-forest-900 text-sm">
                                    {(match.components.quantityFit.value * 100).toFixed(0)}%
                                  </strong>
                                  <span className="text-[10px] text-charcoal-500 block">+{match.components.quantityFit.contribution}</span>
                                </div>

                                <div className="p-2 bg-charcoal-50 rounded-lg">
                                  <span className="text-charcoal-500 block">Deadline Slack (w=0.20)</span>
                                  <strong className="text-forest-900 text-sm">
                                    {(match.components.deadlineSlack.value * 100).toFixed(0)}%
                                  </strong>
                                  <span className="text-[10px] text-charcoal-500 block">+{match.components.deadlineSlack.contribution}</span>
                                </div>

                                <div className="p-2 bg-charcoal-50 rounded-lg">
                                  <span className="text-charcoal-500 block">Category Fit (w=0.15)</span>
                                  <strong className="text-forest-900 text-sm">
                                    {(match.components.categoryFit.value * 100).toFixed(0)}%
                                  </strong>
                                  <span className="text-[10px] text-charcoal-500 block">+{match.components.categoryFit.contribution}</span>
                                </div>

                                <div className="p-2 bg-charcoal-50 rounded-lg">
                                  <span className="text-charcoal-500 block">Availability (w=0.10)</span>
                                  <strong className="text-forest-900 text-sm">
                                    {(match.components.availability.value * 100).toFixed(0)}%
                                  </strong>
                                  <span className="text-[10px] text-charcoal-500 block">+{match.components.availability.contribution}</span>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-charcoal-500">
            No verified recipients currently meet the hard eligibility constraints for this listing.
          </div>
        )}
      </div>

      {/* Excluded Recipients Section with Reasons */}
      {ineligibleMatches.length > 0 && (
        <div className="bg-white border border-charcoal-200 rounded-2xl shadow-sm p-6 space-y-4">
          <div className="flex items-center space-x-2">
            <span className="text-lg">🚫</span>
            <h3 className="font-bold text-lg text-charcoal-900">
              Excluded Pantries ({ineligibleMatches.length})
            </h3>
          </div>
          <p className="text-xs text-charcoal-600">
            These organisations were safely filtered out by hard safety, radius, or capacity constraints (Section 8.2).
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-charcoal-800">
              <thead className="bg-charcoal-50 text-xs font-bold text-charcoal-500 uppercase tracking-wider border-b">
                <tr>
                  <th className="py-2.5 px-4">Organisation</th>
                  <th className="py-2.5 px-4">Area</th>
                  <th className="py-2.5 px-4">Distance</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Exclusion Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal-100">
                {ineligibleMatches.map((inelig) => (
                  <tr key={inelig.recipientOrgId} className="hover:bg-charcoal-50">
                    <td className="py-2.5 px-4 font-semibold text-charcoal-900">{inelig.name}</td>
                    <td className="py-2.5 px-4 text-xs text-charcoal-500">{inelig.area}</td>
                    <td className="py-2.5 px-4 text-xs text-charcoal-600">{inelig.distanceKm} km</td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                        Ineligible
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-red-700 font-medium">
                      {inelig.exclusionReason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Mandatory Food Safety Disclaimer */}
      <footer className="text-center text-xs text-charcoal-500 pt-4 border-t border-charcoal-200">
        FoodBridge is an explainable matching coordinator. FoodBridge does not certify food safety.
      </footer>
    </div>
  );
}
