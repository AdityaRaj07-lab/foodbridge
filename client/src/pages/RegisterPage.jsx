import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Utensils, HeartHandshake, AlertCircle, ArrowRight, ShieldCheck, MapPin } from 'lucide-react';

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

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('DONOR');
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    orgName: '',
    orgType: 'RESTAURANT',
    area: 'Malviya Nagar',
    addressLine: '',
    contactPhone: '',
    registrationNumber: '',
    fssaiNumber: '',
    latitude: 26.8535,
    longitude: 75.8100,
  });

  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleAreaChange = (areaName) => {
    const found = JAIPUR_AREAS.find((a) => a.name === areaName);
    setFormData((prev) => ({
      ...prev,
      area: areaName,
      latitude: found ? found.lat : 26.8535,
      longitude: found ? found.lng : 75.8100,
    }));
  };

  const handleRoleChange = (newRole) => {
    setRole(newRole);
    setFormData((prev) => ({
      ...prev,
      orgType: newRole === 'DONOR' ? 'RESTAURANT' : 'NGO',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const payload = {
      fullName: formData.fullName,
      email: formData.email,
      password: formData.password,
      phone: formData.phone || undefined,
      role,
      organisation: {
        name: formData.orgName,
        type: formData.orgType,
        addressLine: formData.addressLine,
        area: formData.area,
        city: 'Jaipur',
        latitude: Number(formData.latitude),
        longitude: Number(formData.longitude),
        contactPhone: formData.contactPhone,
        registrationNumber: formData.registrationNumber || undefined,
        fssaiNumber: formData.fssaiNumber || undefined,
      },
    };

    try {
      const { user } = await register(payload);
      if (user.role === 'DONOR') navigate('/donor', { replace: true });
      else if (user.role === 'RECIPIENT') navigate('/recipient', { replace: true });
      else navigate('/', { replace: true });
    } catch (err) {
      const errDetails = err.response?.data?.error?.details;
      if (errDetails && Array.isArray(errDetails)) {
        setError(errDetails.map((d) => d.message).join('; '));
      } else {
        setError(err.response?.data?.error?.message || 'Registration failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-10 px-4 sm:px-6">
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-charcoal-200 space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-charcoal-900">Register Your Organisation</h1>
          <p className="text-xs text-charcoal-500 mt-1">Join the FoodBridge network in Jaipur</p>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-2 gap-3 p-1.5 bg-charcoal-100 rounded-2xl">
          <button
            type="button"
            onClick={() => handleRoleChange('DONOR')}
            className={`flex items-center justify-center space-x-2 py-3 px-4 rounded-xl text-sm font-bold transition ${
              role === 'DONOR'
                ? 'bg-forest-900 text-white shadow-sm'
                : 'text-charcoal-700 hover:text-charcoal-900'
            }`}
          >
            <Utensils className="w-4 h-4" />
            <span>Surplus Donor</span>
          </button>
          <button
            type="button"
            onClick={() => handleRoleChange('RECIPIENT')}
            className={`flex items-center justify-center space-x-2 py-3 px-4 rounded-xl text-sm font-bold transition ${
              role === 'RECIPIENT'
                ? 'bg-forest-900 text-white shadow-sm'
                : 'text-charcoal-700 hover:text-charcoal-900'
            }`}
          >
            <HeartHandshake className="w-4 h-4" />
            <span>Recipient Agency</span>
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section: Coordinator Details */}
          <div>
            <h3 className="text-xs font-bold text-forest-900 uppercase tracking-wider mb-3">
              1. Primary Coordinator Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="contact@org.org"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">Password * (Min 8 chars, mixed case & numbers)</label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">Mobile Phone *</label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value, contactPhone: formData.contactPhone || e.target.value })}
                  placeholder="10-digit number"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>
            </div>
          </div>

          {/* Section: Organisation Details */}
          <div className="pt-4 border-t border-charcoal-200">
            <h3 className="text-xs font-bold text-forest-900 uppercase tracking-wider mb-3">
              2. Organisation Profile
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">Organisation Name *</label>
                <input
                  type="text"
                  required
                  value={formData.orgName}
                  onChange={(e) => setFormData({ ...formData, orgName: e.target.value })}
                  placeholder={role === 'DONOR' ? 'e.g. Royal Palace Hotel' : 'e.g. Jaipur Seva Trust'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">Organisation Type *</label>
                <select
                  value={formData.orgType}
                  onChange={(e) => setFormData({ ...formData, orgType: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800 bg-white"
                >
                  {role === 'DONOR' ? (
                    <>
                      <option value="RESTAURANT">Restaurant</option>
                      <option value="HOTEL">Hotel</option>
                      <option value="CAFE">Café</option>
                      <option value="HOSTEL_MESS">Hostel Mess / Canteen</option>
                      <option value="CATERER">Catering Service</option>
                      <option value="OTHER_FOOD_BUSINESS">Other Food Business</option>
                    </>
                  ) : (
                    <>
                      <option value="NGO">Non-Governmental Organisation (NGO)</option>
                      <option value="COMMUNITY_KITCHEN">Community Kitchen</option>
                      <option value="SHELTER">Shelter Home</option>
                      <option value="FOOD_BANK">Food Bank</option>
                      <option value="CHARITY">Charitable Trust</option>
                      <option value="OTHER_RECIPIENT">Other Relief Agency</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">Jaipur Locality / Area *</label>
                <select
                  value={formData.area}
                  onChange={(e) => handleAreaChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800 bg-white"
                >
                  {JAIPUR_AREAS.map((a) => (
                    <option key={a.name} value={a.name}>{a.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">Street Address *</label>
                <input
                  type="text"
                  required
                  value={formData.addressLine}
                  onChange={(e) => setFormData({ ...formData, addressLine: e.target.value })}
                  placeholder="Street / Plot number / Landmark"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">Organisation Phone *</label>
                <input
                  type="tel"
                  required
                  value={formData.contactPhone}
                  onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                  placeholder="Official landline or mobile"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">Registration Number (NGO/Trust/Company)</label>
                <input
                  type="text"
                  value={formData.registrationNumber}
                  onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                  placeholder="Optional registration ID"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                />
              </div>

              {role === 'DONOR' && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                    FSSAI Licence / Registration Number (Recommended for Donors)
                  </label>
                  <input
                    type="text"
                    value={formData.fssaiNumber}
                    onChange={(e) => setFormData({ ...formData, fssaiNumber: e.target.value })}
                    placeholder="14-digit FSSAI number (e.g. 12214012000001)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
                  />
                  <p className="text-[11px] text-charcoal-500 mt-1">
                    Food businesses are encouraged to provide their FSSAI registration to accelerate verification.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Verification Notice */}
          <div className="bg-forest-50 p-4 rounded-2xl border border-forest-200 text-xs text-forest-900 flex items-start space-x-3">
            <ShieldCheck className="w-5 h-5 text-forest-700 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Admin Verification Required: </span>
              Newly registered organisations start in <code>PENDING</code> status. An administrator reviews your organisation details before listings or requests can be published.
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-xl font-bold bg-accent-500 hover:bg-accent-600 text-forest-950 transition disabled:opacity-50 flex items-center justify-center space-x-2 shadow-sm"
          >
            <span>{loading ? 'Submitting Registration...' : 'Complete Registration'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="text-center text-xs text-charcoal-600 pt-2">
          <span>Already registered? </span>
          <Link to="/login" className="font-semibold text-forest-800 hover:text-forest-950 underline">
            Sign in here
          </Link>
        </div>
      </div>
    </div>
  );
}
