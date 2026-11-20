import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import LocationPicker from '../components/map/LocationPicker';
import {
  Building,
  User,
  ShieldCheck,
  Scale,
  Check,
  AlertCircle,
  Clock,
  MapPin,
  FileText,
  Save,
  AlertTriangle,
} from 'lucide-react';

const JAIPUR_AREAS = [
  { name: 'Malviya Nagar', lat: 26.8535, lng: 75.8100 },
  { name: 'Vaishali Nagar', lat: 26.9120, lng: 75.7430 },
  { name: 'C-Scheme', lat: 26.9055, lng: 75.8030 },
  { name: 'Mansarovar', lat: 26.8490, lng: 75.7650 },
  { name: 'Jagatpura', lat: 26.8270, lng: 75.8540 },
  { name: 'Sodala', lat: 26.9160, lng: 75.7770 },
  { name: 'Raja Park', lat: 26.8920, lng: 75.8280 },
  { name: 'Bani Park', lat: 26.9320, lng: 75.7920 },
];

export default function ProfilePage() {
  const { user, organisation, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('org');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  // Categories list
  const [allCategories, setAllCategories] = useState([]);

  // Org form state
  const [orgData, setOrgData] = useState({
    name: organisation?.name || '',
    description: organisation?.description || '',
    addressLine: organisation?.addressLine || '',
    area: organisation?.area || 'Malviya Nagar',
    contactPhone: organisation?.contactPhone || '',
    registrationNumber: organisation?.registrationNumber || '',
    fssaiNumber: organisation?.fssaiNumber || '',
    latitude: organisation?.latitude || 26.8535,
    longitude: organisation?.longitude || 75.8100,
    typicalSurplus: organisation?.donorProfile?.typicalSurplus || '',
    pickupHours: organisation?.donorProfile?.pickupHours || '',
  });

  // User form state
  const [userData, setUserData] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    currentPassword: '',
    newPassword: '',
  });

  // Verification form state
  const [verificationData, setVerificationData] = useState({
    registrationNumber: organisation?.registrationNumber || '',
    fssaiNumber: organisation?.fssaiNumber || '',
    documentUrl: '',
    notes: '',
  });

  // Recipient settings form state
  const [recipientSettings, setRecipientSettings] = useState({
    serviceRadiusKm: organisation?.recipientProfile?.serviceRadiusKm || 10,
    availableFrom: organisation?.recipientProfile?.availableFrom || '09:00',
    availableTo: organisation?.recipientProfile?.availableTo || '21:00',
    isAcceptingFood: organisation?.recipientProfile?.isAcceptingFood ?? true,
    beneficiariesNote: organisation?.recipientProfile?.beneficiariesNote || '',
  });

  // Capacities
  const [capacities, setCapacities] = useState({
    PORTIONS: 50,
    KG: 20,
    LITRES: 15,
    PACKETS: 30,
  });

  // Selected categories
  const [selectedCategories, setSelectedCategories] = useState({});

  useEffect(() => {
    // Load categories
    api.get('/categories').then((res) => {
      setAllCategories(res.data.data.categories || []);
    }).catch(() => {});

    // Sync org recipient capacities if available
    if (organisation?.recipientProfile) {
      if (organisation.recipientProfile.capacities) {
        const capsMap = { ...capacities };
        organisation.recipientProfile.capacities.forEach((c) => {
          capsMap[c.unit] = Number(c.maxPerDay);
        });
        setCapacities(capsMap);
      }
      if (organisation.recipientProfile.categories) {
        const catMap = {};
        organisation.recipientProfile.categories.forEach((rc) => {
          catMap[rc.categoryId] = rc.preferred;
        });
        setSelectedCategories(catMap);
      }
    }
  }, [organisation]);

  const clearMessages = () => {
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const handleUpdateOrg = async (e) => {
    e.preventDefault();
    clearMessages();
    setLoading(true);
    try {
      await api.patch('/organisations/me', {
        ...orgData,
        latitude: Number(orgData.latitude),
        longitude: Number(orgData.longitude),
      });
      await refreshUser();
      setSuccessMsg('Organisation profile updated successfully!');
    } catch (err) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to update organisation.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    clearMessages();
    setLoading(true);
    try {
      const payload = {
        fullName: userData.fullName,
        phone: userData.phone || undefined,
      };
      if (userData.newPassword) {
        payload.currentPassword = userData.currentPassword;
        payload.newPassword = userData.newPassword;
      }
      await api.patch('/users/me', payload);
      await refreshUser();
      setUserData((prev) => ({ ...prev, currentPassword: '', newPassword: '' }));
      setSuccessMsg('Account details updated successfully!');
    } catch (err) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to update account.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitVerification = async (e) => {
    e.preventDefault();
    clearMessages();
    setLoading(true);
    try {
      await api.post('/verification', verificationData);
      await refreshUser();
      setSuccessMsg('Verification documents submitted for admin review!');
    } catch (err) {
      setErrorMsg(err.response?.data?.error?.message || 'Submission failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRecipientSettings = async (e) => {
    e.preventDefault();
    clearMessages();
    setLoading(true);
    try {
      // 1. Update settings
      await api.patch('/recipients/me/settings', {
        serviceRadiusKm: Number(recipientSettings.serviceRadiusKm),
        availableFrom: recipientSettings.availableFrom || null,
        availableTo: recipientSettings.availableTo || null,
        isAcceptingFood: recipientSettings.isAcceptingFood,
        beneficiariesNote: recipientSettings.beneficiariesNote || null,
      });

      // 2. Update capacities
      const capsPayload = Object.entries(capacities).map(([unit, maxPerDay]) => ({
        unit,
        maxPerDay: Number(maxPerDay),
      }));
      await api.put('/recipients/me/capacities', { capacities: capsPayload });

      // 3. Update categories
      const catsPayload = Object.entries(selectedCategories)
        .filter(([_, active]) => active !== undefined)
        .map(([categoryId, preferred]) => ({
          categoryId,
          preferred: Boolean(preferred),
        }));
      if (catsPayload.length > 0) {
        await api.put('/recipients/me/categories', { categories: catsPayload });
      }

      await refreshUser();
      setSuccessMsg('Recipient capacity and operating settings saved successfully!');
    } catch (err) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to save recipient settings.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900">
          Profile & Settings
        </h1>
        <p className="text-sm text-charcoal-500 mt-1">
          Manage your organisation profile, food safety documents, and redistribution settings.
        </p>
      </div>

      {/* Status Banners */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-green-50 border border-green-200 text-green-800 text-sm flex items-center space-x-2">
          <Check className="w-5 h-5 flex-shrink-0 text-green-600" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center space-x-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-charcoal-200 space-x-4 overflow-x-auto text-sm font-semibold">
        <button
          onClick={() => { setActiveTab('org'); clearMessages(); }}
          className={`pb-3 border-b-2 flex items-center space-x-2 transition ${
            activeTab === 'org'
              ? 'border-forest-900 text-forest-900'
              : 'border-transparent text-charcoal-500 hover:text-charcoal-800'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Organisation</span>
        </button>

        <button
          onClick={() => { setActiveTab('user'); clearMessages(); }}
          className={`pb-3 border-b-2 flex items-center space-x-2 transition ${
            activeTab === 'user'
              ? 'border-forest-900 text-forest-900'
              : 'border-transparent text-charcoal-500 hover:text-charcoal-800'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Coordinator Account</span>
        </button>

        <button
          onClick={() => { setActiveTab('verification'); clearMessages(); }}
          className={`pb-3 border-b-2 flex items-center space-x-2 transition ${
            activeTab === 'verification'
              ? 'border-forest-900 text-forest-900'
              : 'border-transparent text-charcoal-500 hover:text-charcoal-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Verification & Compliance</span>
        </button>

        {user?.role === 'RECIPIENT' && (
          <button
            onClick={() => { setActiveTab('recipient'); clearMessages(); }}
            className={`pb-3 border-b-2 flex items-center space-x-2 transition ${
              activeTab === 'recipient'
                ? 'border-forest-900 text-forest-900'
                : 'border-transparent text-charcoal-500 hover:text-charcoal-800'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>Capacity & Categories</span>
          </button>
        )}
      </div>

      {/* Tab 1: Organisation Profile */}
      {activeTab === 'org' && (
        <form onSubmit={handleUpdateOrg} className="bg-white p-6 sm:p-8 rounded-3xl border border-charcoal-200 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Organisation Name</label>
              <input
                type="text"
                required
                value={orgData.name}
                onChange={(e) => setOrgData({ ...orgData, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Official Contact Phone</label>
              <input
                type="tel"
                required
                value={orgData.contactPhone}
                onChange={(e) => setOrgData({ ...orgData, contactPhone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Organisation Description</label>
              <textarea
                rows={2}
                value={orgData.description}
                onChange={(e) => setOrgData({ ...orgData, description: e.target.value })}
                placeholder="Mission, typical surplus, or community demographics served..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Jaipur Locality / Area</label>
              <select
                value={orgData.area}
                onChange={(e) => {
                  const found = JAIPUR_AREAS.find((a) => a.name === e.target.value);
                  setOrgData({
                    ...orgData,
                    area: e.target.value,
                    latitude: found ? found.lat : orgData.latitude,
                    longitude: found ? found.lng : orgData.longitude,
                  });
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800 bg-white"
              >
                {JAIPUR_AREAS.map((a) => (
                  <option key={a.name} value={a.name}>{a.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Street Address</label>
              <input
                type="text"
                required
                value={orgData.addressLine}
                onChange={(e) => setOrgData({ ...orgData, addressLine: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
            </div>

            {user?.role === 'DONOR' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1">Standard Pickup Hours</label>
                  <input
                    type="text"
                    value={orgData.pickupHours}
                    onChange={(e) => setOrgData({ ...orgData, pickupHours: e.target.value })}
                    placeholder="e.g. 21:30 - 23:00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1">Typical Surplus Types</label>
                  <input
                    type="text"
                    value={orgData.typicalSurplus}
                    onChange={(e) => setOrgData({ ...orgData, typicalSurplus: e.target.value })}
                    placeholder="e.g. Cooked lunch buffet, bread rolls"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                  />
                </div>
              </>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal-700 mb-2">
              Precise Geolocation (Jaipur)
            </label>
            <LocationPicker
              latitude={Number(orgData.latitude)}
              longitude={Number(orgData.longitude)}
              onLocationChange={(lat, lng) => setOrgData((prev) => ({ ...prev, latitude: lat, longitude: lng }))}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl font-bold bg-forest-900 text-white hover:bg-forest-800 transition disabled:opacity-50 shadow-sm"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? 'Saving...' : 'Save Organisation Profile'}</span>
          </button>
        </form>
      )}

      {/* Tab 2: Coordinator Account */}
      {activeTab === 'user' && (
        <form onSubmit={handleUpdateUser} className="bg-white p-6 sm:p-8 rounded-3xl border border-charcoal-200 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Coordinator Name</label>
              <input
                type="text"
                required
                value={userData.fullName}
                onChange={(e) => setUserData({ ...userData, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Mobile Phone</label>
              <input
                type="tel"
                value={userData.phone}
                onChange={(e) => setUserData({ ...userData, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-charcoal-200">
            <h3 className="text-xs font-bold text-charcoal-800 uppercase tracking-wider mb-3">
              Change Password (Optional)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">Current Password</label>
                <input
                  type="password"
                  value={userData.currentPassword}
                  onChange={(e) => setUserData({ ...userData, currentPassword: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">New Password (8+ chars, mixed)</label>
                <input
                  type="password"
                  value={userData.newPassword}
                  onChange={(e) => setUserData({ ...userData, newPassword: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl font-bold bg-forest-900 text-white hover:bg-forest-800 transition disabled:opacity-50 shadow-sm"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? 'Updating...' : 'Update Account Settings'}</span>
          </button>
        </form>
      )}

      {/* Tab 3: Verification & Compliance */}
      {activeTab === 'verification' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-charcoal-200 space-y-6">
          <div className="flex items-center justify-between p-4 rounded-2xl bg-cream-100 border border-charcoal-200">
            <div>
              <p className="text-xs font-semibold text-charcoal-600 uppercase">Current Verification Status</p>
              <p className={`text-xl font-extrabold ${
                organisation?.verificationStatus === 'VERIFIED' ? 'text-green-700' : 'text-amber-700'
              }`}>
                {organisation?.verificationStatus}
              </p>
            </div>
            <div className="text-right text-xs text-charcoal-500">
              {organisation?.verifiedAt ? (
                <span>Verified on {new Date(organisation.verifiedAt).toLocaleDateString()}</span>
              ) : (
                <span>Awaiting administrative review</span>
              )}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-1">
            <p className="font-bold">Platform Review Disclaimer:</p>
            <p>
              FoodBridge verification is an internal administrative review of submitted records to encourage accountability. It is <strong>not a legal, regulatory, or food-safety guarantee</strong> by FoodBridge or FSSAI.
            </p>
          </div>

          <form onSubmit={handleSubmitVerification} className="space-y-4 pt-2">
            <h3 className="text-xs font-bold text-charcoal-800 uppercase tracking-wider">
              Submit / Update Credentials
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                  Registration Number (NGO / Trust / Business)
                </label>
                <input
                  type="text"
                  value={verificationData.registrationNumber}
                  onChange={(e) => setVerificationData({ ...verificationData, registrationNumber: e.target.value })}
                  placeholder="e.g. RAJ-REG-2023-889"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                  FSSAI Registration / Licence (Donors)
                </label>
                <input
                  type="text"
                  value={verificationData.fssaiNumber}
                  onChange={(e) => setVerificationData({ ...verificationData, fssaiNumber: e.target.value })}
                  placeholder="14-digit number"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                  Public Document / Certificate URL
                </label>
                <input
                  type="url"
                  value={verificationData.documentUrl}
                  onChange={(e) => setVerificationData({ ...verificationData, documentUrl: e.target.value })}
                  placeholder="https://drive.google.com/... or https://yoursite.org/certificate.pdf"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                  Additional Notes for Moderator
                </label>
                <textarea
                  rows={2}
                  value={verificationData.notes}
                  onChange={(e) => setVerificationData({ ...verificationData, notes: e.target.value })}
                  placeholder="Any details regarding hygiene certification or volunteer food safety training..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl font-bold bg-accent-500 hover:bg-accent-600 text-forest-950 transition disabled:opacity-50 shadow-sm"
            >
              <FileText className="w-4 h-4" />
              <span>{loading ? 'Submitting...' : 'Submit Credentials for Review'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Tab 4: Recipient Settings & Capacity */}
      {activeTab === 'recipient' && user?.role === 'RECIPIENT' && (
        <form onSubmit={handleUpdateRecipientSettings} className="bg-white p-6 sm:p-8 rounded-3xl border border-charcoal-200 space-y-6">
          <div>
            <h3 className="text-xs font-bold text-forest-900 uppercase tracking-wider mb-3">
              1. Daily Capacity Quotas (Per Unit)
            </h3>
            <p className="text-xs text-charcoal-600 mb-4">
              Specify the maximum surplus your facility can safely distribute per day. Units are strictly distinct and never aggregated together.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {['PORTIONS', 'KG', 'LITRES', 'PACKETS'].map((unit) => (
                <div key={unit} className="p-4 rounded-2xl bg-cream-100 border border-charcoal-200">
                  <label className="block text-xs font-bold text-charcoal-800 mb-1">{unit}</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={capacities[unit] || ''}
                    onChange={(e) => setCapacities({ ...capacities, [unit]: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-charcoal-300 text-sm font-semibold text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-forest-800 bg-white"
                  />
                  <span className="text-[10px] text-charcoal-500 mt-1 block">Max per day</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-charcoal-200">
            <h3 className="text-xs font-bold text-forest-900 uppercase tracking-wider mb-3">
              2. Accepted & Preferred Food Categories
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {allCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="p-3.5 rounded-2xl border border-charcoal-200 flex items-center justify-between"
                >
                  <div>
                    <h4 className="text-sm font-bold text-charcoal-900">{cat.name}</h4>
                    {cat.requiresColdChain && (
                      <span className="text-[10px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                        Cold chain required
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategories((prev) => ({
                          ...prev,
                          [cat.id]: !prev[cat.id],
                        }));
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                        selectedCategories[cat.id]
                          ? 'bg-forest-900 text-white'
                          : 'bg-charcoal-100 text-charcoal-700 hover:bg-charcoal-200'
                      }`}
                    >
                      {selectedCategories[cat.id] ? 'Preferred' : 'Accepted'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-charcoal-200">
            <h3 className="text-xs font-bold text-forest-900 uppercase tracking-wider mb-3">
              3. Operational Radius & Availability
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                  Service Radius (km)
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  step="0.5"
                  required
                  value={recipientSettings.serviceRadiusKm}
                  onChange={(e) => setRecipientSettings({ ...recipientSettings, serviceRadiusKm: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                  Operating From (HH:mm)
                </label>
                <input
                  type="time"
                  value={recipientSettings.availableFrom}
                  onChange={(e) => setRecipientSettings({ ...recipientSettings, availableFrom: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                  Operating Until (HH:mm)
                </label>
                <input
                  type="time"
                  value={recipientSettings.availableTo}
                  onChange={(e) => setRecipientSettings({ ...recipientSettings, availableTo: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                  Beneficiary Demographics Note
                </label>
                <input
                  type="text"
                  value={recipientSettings.beneficiariesNote}
                  onChange={(e) => setRecipientSettings({ ...recipientSettings, beneficiariesNote: e.target.value })}
                  placeholder="e.g. Shelter home for 60 children and 25 senior citizens"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              <div className="sm:col-span-3 flex items-center space-x-3 pt-2">
                <input
                  type="checkbox"
                  id="isAccepting"
                  checked={recipientSettings.isAcceptingFood}
                  onChange={(e) => setRecipientSettings({ ...recipientSettings, isAcceptingFood: e.target.checked })}
                  className="w-4 h-4 text-forest-900 rounded focus:ring-forest-800"
                />
                <label htmlFor="isAccepting" className="text-xs font-semibold text-charcoal-800 cursor-pointer">
                  Currently accepting food donations (Toggle off during maintenance or storage saturation)
                </label>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl font-bold bg-forest-900 text-white hover:bg-forest-800 transition disabled:opacity-50 shadow-sm"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? 'Saving...' : 'Save Recipient Settings'}</span>
          </button>
        </form>
      )}
    </div>
  );
}
