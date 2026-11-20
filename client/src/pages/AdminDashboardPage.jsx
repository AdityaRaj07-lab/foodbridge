import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, Users, Building, AlertCircle, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AdminDashboardPage() {
  const { user } = useAuth();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900">
            Platform Administration
          </h1>
          <p className="text-sm text-charcoal-500 mt-1">
            FoodBridge Jaipur Moderation & Governance Panel
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm">
          <p className="text-xs font-semibold text-charcoal-500 uppercase">Verification Queue</p>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-2xl font-bold text-amber-600">Pending</span>
            <Building className="w-5 h-5 text-charcoal-400" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm">
          <p className="text-xs font-semibold text-charcoal-500 uppercase">Active Organisations</p>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-2xl font-bold text-charcoal-900">Active</span>
            <Users className="w-5 h-5 text-charcoal-400" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm">
          <p className="text-xs font-semibold text-charcoal-500 uppercase">Open Issue Reports</p>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-2xl font-bold text-charcoal-900">0</span>
            <AlertCircle className="w-5 h-5 text-charcoal-400" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-charcoal-200 shadow-sm">
          <p className="text-xs font-semibold text-charcoal-500 uppercase">Admin Logs</p>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-2xl font-bold text-charcoal-900">Logged</span>
            <FileText className="w-5 h-5 text-charcoal-400" />
          </div>
        </div>
      </div>
    </div>
  );
}
