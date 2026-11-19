import React from 'react';
import { ShieldCheck, Info, Clock, AlertTriangle, CheckSquare, EyeOff, Layers } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <h1 className="text-3xl font-extrabold text-charcoal-900">About FoodBridge Jaipur</h1>
        <p className="text-charcoal-600 mt-2 text-base">
          Research-grounded surplus-food recovery protocol for human consumption in Jaipur, Rajasthan.
        </p>
      </div>

      {/* Safety Notice Card */}
      <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 text-amber-950 space-y-3">
        <div className="flex items-center space-x-2 font-bold text-lg text-amber-900">
          <AlertTriangle className="w-6 h-6 text-amber-600" />
          <h2>Food Safety & Regulatory Compliance Principles</h2>
        </div>
        <p className="text-sm leading-relaxed text-amber-900">
          <strong>FoodBridge does not certify food safety or quality.</strong> All surplus food listed on this platform is exclusively for <strong>human consumption</strong> (never animal feed or compost in this system). Donors must provide preparation timestamps, storage conditions, and a mandatory declaration that food has been stored hygienically. Recipients hold the absolute right and duty to inspect food upon physical pickup and reject any donation failing organoleptic or temperature criteria.
        </p>
        <p className="text-xs text-amber-800">
          Note: In accordance with FSSAI (Food Safety and Standards Authority of India) surplus food regulations, registered food businesses and surplus agencies must maintain proper hygiene, temperature controls, and traceability records.
        </p>
      </div>

      {/* Roles & Responsibilities */}
      <div className="bg-white rounded-2xl border border-charcoal-200 p-6 space-y-4">
        <h2 className="text-xl font-bold text-charcoal-900 flex items-center space-x-2">
          <Layers className="w-5 h-5 text-forest-700" />
          <span>Platform Roles & Accountabilities</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          <div className="p-4 rounded-xl bg-forest-50 border border-forest-200">
            <h3 className="font-bold text-forest-900">Donors</h3>
            <p className="text-xs text-forest-800 mt-1">
              Restaurants, cafes, hotels, hostel messes, and caterers. Responsible for accurate quantities, hygienic storage, mandatory safety declarations, and handover dispatch confirmation.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-accent-50 border border-accent-200">
            <h3 className="font-bold text-accent-900">Recipients</h3>
            <p className="text-xs text-accent-900 mt-1">
              NGOs, community kitchens, shelters, and food banks. Responsible for maintaining daily capacity quotas, inspecting food upon handover, and confirming verified delivered quantities.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-charcoal-100 border border-charcoal-200">
            <h3 className="font-bold text-charcoal-900">Administrators</h3>
            <p className="text-xs text-charcoal-700 mt-1">
              Platform moderators. Review organisation registration/FSSAI documents, triage safety reports, and enforce platform hygiene and suspension policies with recorded audit logs.
            </p>
          </div>
        </div>
      </div>

      {/* Honest Definitions */}
      <div className="bg-white rounded-2xl border border-charcoal-200 p-6 space-y-4">
        <h2 className="text-xl font-bold text-charcoal-900 flex items-center space-x-2">
          <CheckSquare className="w-5 h-5 text-forest-700" />
          <span>Honest Metric Definitions</span>
        </h2>
        <p className="text-sm text-charcoal-600">
          Following research best practices (Spang et al. 2019; Hecht & Neff 2019), FoodBridge strictly tracks quantities per unit (Portions, Kg, Litres, Packets) and never converts or aggregates across differing units.
        </p>
        <div className="space-y-3 pt-2 text-sm">
          <div className="flex items-start space-x-3">
            <span className="font-mono text-xs font-bold bg-charcoal-200 px-2 py-1 rounded">Listed</span>
            <p className="text-charcoal-700 text-xs">Total quantity offered by verified donors on the platform.</p>
          </div>
          <div className="flex items-start space-x-3">
            <span className="font-mono text-xs font-bold bg-blue-100 text-blue-800 px-2 py-1 rounded">Collected</span>
            <p className="text-charcoal-700 text-xs">Quantity confirmed by the donor as having left their premises with the designated collector.</p>
          </div>
          <div className="flex items-start space-x-3">
            <span className="font-mono text-xs font-bold bg-green-100 text-green-800 px-2 py-1 rounded">Delivered</span>
            <p className="text-charcoal-700 text-xs"><strong>The only metric counted as recovered food.</strong> Quantity inspected, verified, and accepted by the recipient organisation.</p>
          </div>
        </div>
      </div>

      {/* Privacy Guarantee */}
      <div className="bg-white rounded-2xl border border-charcoal-200 p-6 space-y-4">
        <h2 className="text-xl font-bold text-charcoal-900 flex items-center space-x-2">
          <EyeOff className="w-5 h-5 text-forest-700" />
          <span>Privacy & Approximate Location Policy</span>
        </h2>
        <p className="text-sm text-charcoal-600 leading-relaxed">
          Public browse views and initial matching listings expose only approximate geographic areas (coordinates rounded to 2 decimal places, ~1 km radius) and area names. Exact street addresses, premise instructions, and coordinator phone numbers are disclosed strictly to the counterpart organisation once a donation request has reached <code>ACCEPTED</code> status.
        </p>
      </div>
    </div>
  );
}
