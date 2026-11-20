import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Search,
  Filter,
  MapPin,
  Clock,
  Utensils,
  List,
  Map as MapIcon,
  ShieldAlert,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

export default function BrowsePage() {
  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'map'

  // Filter state
  const [selectedUnit, setSelectedUnit] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // Load categories
    api.get('/categories').then((res) => {
      setCategories(res.data.data.categories || []);
    }).catch(() => {});

    fetchListings();
  }, [selectedUnit, selectedCategory]);

  const fetchListings = async () => {
    setLoading(true);
    try {
      const params = { status: 'AVAILABLE' };
      if (selectedUnit) params.unit = selectedUnit;
      if (selectedCategory) params.categoryId = selectedCategory;

      const res = await api.get('/listings', { params });
      setListings(res.data.data.listings || []);
    } catch (err) {
      console.error('Failed to load listings', err);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredListings = () => {
    if (!searchQuery.trim()) return listings;
    const query = searchQuery.toLowerCase();
    return listings.filter((l) =>
      l.title.toLowerCase().includes(query) ||
      l.pickupArea.toLowerCase().includes(query) ||
      (l.donorOrg?.name && l.donorOrg.name.toLowerCase().includes(query))
    );
  };

  const filteredListings = getFilteredListings();

  const getStorageBadge = (condition) => {
    switch (condition) {
      case 'HOT_HELD':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-200">Hot-Held (&gt;65°C)</span>;
      case 'REFRIGERATED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">Chilled (&lt;5°C)</span>;
      case 'FROZEN':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">Frozen (&lt;-18°C)</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-charcoal-100 text-charcoal-800 border border-charcoal-200">Room Temp</span>;
    }
  };

  const getRemainingTime = (deadlineStr) => {
    const diff = new Date(deadlineStr) - new Date();
    if (diff <= 0) return 'Expired';
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (hours > 0) return `${hours}h ${mins}m left`;
    return `${mins}m left`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900">
            Available Surplus Food in Jaipur
          </h1>
          <p className="text-sm text-charcoal-500 mt-1">
            Real-time surplus listings from verified food businesses • Human consumption only
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex items-center space-x-2 bg-white p-1 rounded-2xl border border-charcoal-200 shadow-sm self-start sm:self-auto">
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
              viewMode === 'list'
                ? 'bg-forest-900 text-white shadow-sm'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            <List className="w-4 h-4" />
            <span>List View</span>
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
              viewMode === 'map'
                ? 'bg-forest-900 text-white shadow-sm'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            <span>Approx. Map View</span>
          </button>
        </div>
      </div>

      {/* Safety & Privacy Notice */}
      <div className="p-3.5 rounded-2xl bg-cream-100 border border-charcoal-200 text-xs text-charcoal-700 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span>
            <strong>Approximate Locations: </strong> Public and browse maps show ~1 km area coordinates for donor privacy. Exact addresses are revealed upon request acceptance.
          </span>
        </div>
        <span className="hidden md:inline-block text-[11px] text-amber-800 font-semibold bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300">
          Food safety not certified by platform
        </span>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-charcoal-200 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-charcoal-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, area, or donor..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-charcoal-300 text-xs focus:outline-none focus:ring-2 focus:ring-forest-800"
          />
        </div>

        <div>
          <select
            value={selectedUnit}
            onChange={(e) => setSelectedUnit(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-charcoal-300 text-xs focus:outline-none focus:ring-2 focus:ring-forest-800 bg-white"
          >
            <option value="">All Measurement Units</option>
            <option value="PORTIONS">PORTIONS (Meals)</option>
            <option value="KG">KG (Weight)</option>
            <option value="LITRES">LITRES (Liquid / Milk)</option>
            <option value="PACKETS">PACKETS (Packaged)</option>
          </select>
        </div>

        <div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-charcoal-300 text-xs focus:outline-none focus:ring-2 focus:ring-forest-800 bg-white"
          >
            <option value="">All Food Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Content Rendering */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-forest-900"></div>
        </div>
      ) : filteredListings.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-charcoal-200 p-8">
          <Utensils className="w-12 h-12 text-charcoal-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-charcoal-900">No active surplus food found</h3>
          <p className="text-xs text-charcoal-500 mt-1 max-w-md mx-auto">
            There are currently no available food listings matching your selected filters. Check back soon as donors regularly update surplus.
          </p>
        </div>
      ) : viewMode === 'list' ? (
        /* List View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredListings.map((listing) => (
            <div
              key={listing.id}
              className="bg-white rounded-3xl border border-charcoal-200 hover:border-forest-700 transition shadow-sm overflow-hidden flex flex-col justify-between"
            >
              <div className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-1.5 flex-wrap gap-1">
                      {listing.isDemo && (
                        <span className="badge-demo text-[10px]">DEMO DATA</span>
                      )}
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-forest-100 text-forest-800 border border-forest-200">
                        {listing.category?.name || 'Food'}
                      </span>
                      {listing.isVegetarian && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-50 text-green-700 border border-green-200">
                          Veg
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-base text-charcoal-900 leading-snug">
                      {listing.title}
                    </h3>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <span className="text-xl font-extrabold text-forest-900">
                      {listing.quantityTotal}
                    </span>
                    <span className="text-[11px] text-charcoal-500 block uppercase font-bold">
                      {listing.unit}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-charcoal-600">
                  <div className="flex items-center space-x-1.5">
                    <MapPin className="w-3.5 h-3.5 text-forest-700 flex-shrink-0" />
                    <span>{listing.pickupArea}, Jaipur (Approx. ~1 km)</span>
                  </div>
                  <div className="flex items-center space-x-1.5 text-amber-800 font-medium">
                    <Clock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                    <span>Pickup Deadline: {getRemainingTime(listing.pickupDeadline)}</span>
                  </div>
                  <div className="pt-1">
                    {getStorageBadge(listing.storageCondition)}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-cream-50 border-t border-charcoal-200 flex items-center justify-between">
                <span className="text-xs text-charcoal-600 font-medium">
                  By {listing.donorOrg?.name || 'Verified Donor'}
                </span>
                <Link
                  to={`/listings/${listing.id}`}
                  className="inline-flex items-center space-x-1 text-xs font-bold text-forest-900 hover:text-forest-950 group"
                >
                  <span>View Details</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Map View */
        <div className="h-[600px] w-full rounded-3xl overflow-hidden border border-charcoal-300 shadow-sm relative z-0">
          <MapContainer
            center={[26.88, 75.80]}
            zoom={12}
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {filteredListings.map((listing) => (
              <Marker
                key={listing.id}
                position={[listing.latitude, listing.longitude]}
                icon={defaultIcon}
              >
                <Popup>
                  <div className="p-1 space-y-1 text-xs max-w-xs">
                    <h4 className="font-bold text-charcoal-900">{listing.title}</h4>
                    <p className="text-forest-900 font-extrabold">{listing.quantityTotal} {listing.unit}</p>
                    <p className="text-charcoal-600">{listing.pickupArea} (Approx. location)</p>
                    <p className="text-amber-800 font-medium">{getRemainingTime(listing.pickupDeadline)}</p>
                    <div className="pt-2">
                      <Link
                        to={`/listings/${listing.id}`}
                        className="text-xs font-bold text-forest-800 underline block"
                      >
                        View Full Details →
                      </Link>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      )}
    </div>
  );
}
