import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import LocationPicker from '../components/map/LocationPicker';
import {
  Utensils,
  AlertTriangle,
  Clock,
  ShieldCheck,
  MapPin,
  ArrowRight,
  Package,
  Layers,
  CheckCircle2,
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

export default function CreateListingPage() {
  const { user, organisation } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Form State
  const now = new Date();
  const defaultPreparedAt = new Date(now.getTime() - 60 * 60 * 1000).toISOString().slice(0, 16);
  const defaultDeadline = new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString().slice(0, 16);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    categoryId: '',
    quantityTotal: '',
    unit: 'PORTIONS',
    isVegetarian: true,
    allergenNotes: '',
    storageCondition: 'HOT_HELD',
    packagingNotes: '',
    preparedAt: defaultPreparedAt,
    pickupDeadline: defaultDeadline,
    pickupInstructions: '',
    pickupAddressLine: organisation?.addressLine || '',
    pickupArea: organisation?.area || 'Malviya Nagar',
    latitude: organisation?.latitude || 26.8535,
    longitude: organisation?.longitude || 75.8100,
    safetyDeclared: false,
    isDemo: false,
  });

  useEffect(() => {
    api.get('/categories').then((res) => {
      const cats = res.data.data.categories || [];
      setCategories(cats);
      if (cats.length > 0) {
        setFormData((prev) => ({ ...prev, categoryId: cats[0].id }));
      }
    }).catch(() => {});
  }, []);

  const handleAreaChange = (areaName) => {
    const found = JAIPUR_AREAS.find((a) => a.name === areaName);
    setFormData((prev) => ({
      ...prev,
      pickupArea: areaName,
      latitude: found ? found.lat : prev.latitude,
      longitude: found ? found.lng : prev.longitude,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!formData.safetyDeclared) {
      setError('You must accept the mandatory food safety declaration to publish a surplus listing.');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        title: formData.title.trim(),
        description: formData.description ? formData.description.trim() : null,
        categoryId: formData.categoryId,
        quantityTotal: parseFloat(formData.quantityTotal),
        unit: formData.unit,
        isVegetarian: formData.isVegetarian,
        allergenNotes: formData.allergenNotes ? formData.allergenNotes.trim() : null,
        storageCondition: formData.storageCondition,
        packagingNotes: formData.packagingNotes ? formData.packagingNotes.trim() : null,
        preparedAt: new Date(formData.preparedAt).toISOString(),
        pickupDeadline: new Date(formData.pickupDeadline).toISOString(),
        pickupInstructions: formData.pickupInstructions ? formData.pickupInstructions.trim() : null,
        pickupAddressLine: formData.pickupAddressLine.trim(),
        pickupArea: formData.pickupArea,
        latitude: parseFloat(Number(formData.latitude).toFixed(4)),
        longitude: parseFloat(Number(formData.longitude).toFixed(4)),
        safetyDeclared: true,
        isDemo: formData.isDemo,
      };

      const res = await api.post('/listings', payload);
      const created = res.data.data.listing;
      navigate(`/listings/${created.id}`);
    } catch (err) {
      const details = err.response?.data?.error?.details;
      if (details && Array.isArray(details)) {
        setError(details.map((d) => d.message).join('; '));
      } else {
        setError(err.response?.data?.error?.message || 'Failed to create listing.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900">
          List Surplus Food for Recovery
        </h1>
        <p className="text-sm text-charcoal-500 mt-1">
          Provide complete preparation, safety, and collection details for verified Jaipur relief organisations.
        </p>
      </div>

      {/* Safety Notice Card */}
      <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 text-xs flex items-start space-x-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Human Consumption Only & Quality Responsibility: </span>
          FoodBridge coordinates surplus food recovery strictly for human consumption (never animal feed or composting in this system). The platform does not certify food safety. Donors are legally and ethically responsible for the hygienic preparation and temperature holding of listed surplus.
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-6 sm:p-8 rounded-3xl border border-charcoal-200 space-y-8">
        {/* Section 1: Food Overview */}
        <div>
          <h2 className="text-xs font-bold text-forest-900 uppercase tracking-wider mb-4 flex items-center space-x-1.5">
            <Utensils className="w-4 h-4 text-forest-700" />
            <span>1. Food Classification & Quantity</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Listing Title *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Fresh Dal Tadka, Jeera Rice & Mix Veg (40 Portions)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Food Category *
              </label>
              <select
                required
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800 bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Dietary Preference *
              </label>
              <div className="flex space-x-3 pt-2">
                <label className="inline-flex items-center space-x-2 text-sm text-charcoal-800 cursor-pointer">
                  <input
                    type="radio"
                    name="isVegetarian"
                    checked={formData.isVegetarian === true}
                    onChange={() => setFormData({ ...formData, isVegetarian: true })}
                    className="text-forest-900"
                  />
                  <span className="font-semibold text-green-800">Vegetarian (100% Veg)</span>
                </label>
                <label className="inline-flex items-center space-x-2 text-sm text-charcoal-800 cursor-pointer">
                  <input
                    type="radio"
                    name="isVegetarian"
                    checked={formData.isVegetarian === false}
                    onChange={() => setFormData({ ...formData, isVegetarian: false })}
                    className="text-forest-900"
                  />
                  <span className="font-semibold text-charcoal-800">Non-Vegetarian</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Total Quantity *
              </label>
              <input
                type="number"
                min="0.1"
                step="0.1"
                required
                value={formData.quantityTotal}
                onChange={(e) => setFormData({ ...formData, quantityTotal: e.target.value })}
                placeholder="e.g. 40"
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Unit of Measurement *
              </label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800 bg-white"
              >
                <option value="PORTIONS">PORTIONS (Individual Meals)</option>
                <option value="KG">KG (Kilograms)</option>
                <option value="LITRES">LITRES (Liquid / Dairy)</option>
                <option value="PACKETS">PACKETS (Pre-packaged)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Description & Menu Items
              </label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Details of food dishes, banquet source, or serving notes..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Storage & Safety Times */}
        <div className="pt-6 border-t border-charcoal-200">
          <h2 className="text-xs font-bold text-forest-900 uppercase tracking-wider mb-4 flex items-center space-x-1.5">
            <Clock className="w-4 h-4 text-forest-700" />
            <span>2. Storage Conditions & Critical Timelines</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Storage Condition *
              </label>
              <select
                value={formData.storageCondition}
                onChange={(e) => setFormData({ ...formData, storageCondition: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800 bg-white"
              >
                <option value="ROOM_TEMP">Room Temperature (Bakery / Packaged)</option>
                <option value="HOT_HELD">Hot-Held (&gt; 65°C / Bain-marie)</option>
                <option value="REFRIGERATED">Refrigerated (&lt; 5°C Chilled)</option>
                <option value="FROZEN">Frozen (&lt; -18°C)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Allergen Disclosures
              </label>
              <input
                type="text"
                value={formData.allergenNotes}
                onChange={(e) => setFormData({ ...formData, allergenNotes: e.target.value })}
                placeholder="e.g. Contains peanuts, dairy, gluten"
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Preparation Time *
              </label>
              <input
                type="datetime-local"
                required
                value={formData.preparedAt}
                onChange={(e) => setFormData({ ...formData, preparedAt: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Safe Collection Deadline *
              </label>
              <input
                type="datetime-local"
                required
                value={formData.pickupDeadline}
                onChange={(e) => setFormData({ ...formData, pickupDeadline: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
              <span className="text-[10px] text-charcoal-500 mt-1 block">
                Food must be collected before this deadline to maintain food safety feasibility.
              </span>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                Packaging & Handover Notes
              </label>
              <input
                type="text"
                value={formData.packagingNotes}
                onChange={(e) => setFormData({ ...formData, packagingNotes: e.target.value })}
                placeholder="e.g. Bring own containers / Packed in sealed food-grade foil containers"
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Pickup Location */}
        <div className="pt-6 border-t border-charcoal-200">
          <h2 className="text-xs font-bold text-forest-900 uppercase tracking-wider mb-4 flex items-center space-x-1.5">
            <MapPin className="w-4 h-4 text-forest-700" />
            <span>3. Pickup Location in Jaipur</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Jaipur Locality / Area *</label>
              <select
                value={formData.pickupArea}
                onChange={(e) => handleAreaChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800 bg-white"
              >
                {JAIPUR_AREAS.map((a) => (
                  <option key={a.name} value={a.name}>{a.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Exact Pickup Address *</label>
              <input
                type="text"
                required
                value={formData.pickupAddressLine}
                onChange={(e) => setFormData({ ...formData, pickupAddressLine: e.target.value })}
                placeholder="Street address / Gate number"
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
              <span className="text-[10px] text-charcoal-500 mt-1 block">
                Protected by Privacy Policy: visible to recipient ONLY after a request is accepted.
              </span>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-charcoal-700 mb-1">Handover Instructions</label>
              <input
                type="text"
                value={formData.pickupInstructions}
                onChange={(e) => setFormData({ ...formData, pickupInstructions: e.target.value })}
                placeholder="e.g. Park in basement loading bay, ask security for Chef Vikram"
                className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-800"
              />
            </div>
          </div>

          <LocationPicker
            latitude={Number(formData.latitude)}
            longitude={Number(formData.longitude)}
            onLocationChange={(lat, lng) => setFormData((prev) => ({ ...prev, latitude: lat, longitude: lng }))}
          />
        </div>

        {/* Section 4: Mandatory Safety Declaration */}
        <div className="pt-6 border-t border-charcoal-200 space-y-4">
          <div className="p-4 rounded-2xl bg-forest-50 border border-forest-300 space-y-3">
            <div className="flex items-start space-x-3">
              <input
                type="checkbox"
                id="safetyDeclaration"
                required
                checked={formData.safetyDeclared}
                onChange={(e) => setFormData({ ...formData, safetyDeclared: e.target.checked })}
                className="w-5 h-5 text-forest-900 rounded focus:ring-forest-800 mt-0.5 cursor-pointer"
              />
              <label htmlFor="safetyDeclaration" className="text-xs text-forest-950 font-medium leading-relaxed cursor-pointer">
                <strong>Mandatory Food Safety Declaration (Required):</strong> I attest and confirm on behalf of <strong>{organisation?.name}</strong> that this surplus food was prepared under hygienic conditions, has been maintained within safe temperature and storage parameters, and is in wholesome condition fit for immediate human consumption.
              </label>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isDemo"
              checked={formData.isDemo}
              onChange={(e) => setFormData({ ...formData, isDemo: e.target.checked })}
              className="w-4 h-4 text-amber-600 rounded"
            />
            <label htmlFor="isDemo" className="text-xs text-charcoal-600 cursor-pointer">
              Mark this listing as <strong>DEMO DATA</strong> for testing and demonstration purposes.
            </label>
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-4 flex items-center justify-end space-x-4">
          <Link
            to="/donor"
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-charcoal-600 hover:text-charcoal-900"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center space-x-2 px-8 py-3.5 rounded-xl font-bold bg-forest-900 text-white hover:bg-forest-800 transition disabled:opacity-50 shadow-md"
          >
            <span>{loading ? 'Publishing Listing...' : 'Publish Surplus Listing'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </form>
    </div>
  );
}
