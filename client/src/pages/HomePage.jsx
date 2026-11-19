import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Utensils, CheckCircle2, Clock, MapPin, AlertTriangle } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="space-y-16 py-8">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-forest-900 text-white rounded-3xl p-8 sm:p-12 lg:p-16 shadow-xl relative overflow-hidden">
          <div className="max-w-3xl space-y-6 relative z-10">
            <div className="inline-flex items-center space-x-2 bg-forest-800/90 text-accent-400 text-xs font-semibold px-3 py-1.5 rounded-full border border-forest-700">
              <span className="w-2 h-2 rounded-full bg-accent-500 animate-pulse"></span>
              <span>Local Surplus Recovery — Jaipur, Rajasthan</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Bridging surplus food to communities that need it.
            </h1>

            <p className="text-forest-100 text-base sm:text-lg leading-relaxed">
              FoodBridge connects verified food businesses with local NGOs, shelters, and community kitchens across Jaipur using an explainable, rule-based matching engine with two-sided handover accountability.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Link
                to="/register"
                className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl font-bold bg-accent-500 text-forest-950 hover:bg-accent-400 transition shadow-md group"
              >
                <span>Register Your Organisation</span>
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition" />
              </Link>
              <Link
                to="/browse"
                className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl font-semibold bg-forest-800 text-cream-100 hover:bg-forest-700 transition border border-forest-700"
              >
                Browse Surplus Listings
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Safety Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-amber-50 border-l-4 border-accent-500 p-5 rounded-r-2xl shadow-sm flex items-start space-x-4">
          <AlertTriangle className="w-6 h-6 text-accent-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <h4 className="font-bold text-amber-950">Food Safety Notice & Human Consumption Guarantee</h4>
            <p className="text-amber-800 mt-1">
              FoodBridge coordinates surplus food recovery strictly for human consumption. The platform does not certify food safety: donors declare preparation hygiene and storage, and recipient organisations verify and inspect food upon physical handover.
            </p>
          </div>
        </div>
      </section>

      {/* How it Works (3 Steps) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900">How FoodBridge Works</h2>
          <p className="text-charcoal-600 mt-2 text-sm sm:text-base">
            Transparent, rule-based matching designed around capacity limits, travel feasibility, and mutual verification.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Step 1 */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-charcoal-200 hover:border-forest-700 transition">
            <div className="w-12 h-12 rounded-xl bg-forest-100 text-forest-900 flex items-center justify-center font-bold text-lg mb-4">
              1
            </div>
            <h3 className="font-bold text-lg text-charcoal-900 mb-2">Verified Donors List Surplus</h3>
            <p className="text-sm text-charcoal-600 leading-relaxed">
              Hotels, caterers, and restaurants record prepared surplus with exact preparation time, storage condition, safe deadline, and a mandatory hygiene declaration.
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-charcoal-200 hover:border-forest-700 transition">
            <div className="w-12 h-12 rounded-xl bg-forest-100 text-forest-900 flex items-center justify-center font-bold text-lg mb-4">
              2
            </div>
            <h3 className="font-bold text-lg text-charcoal-900 mb-2">Transparent Match & Offer</h3>
            <p className="text-sm text-charcoal-600 leading-relaxed">
              Our rule-based engine evaluates proximity, capacity, and deadline feasibility. Large donations are split safely across multiple recipients with zero over-allocation.
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-charcoal-200 hover:border-forest-700 transition">
            <div className="w-12 h-12 rounded-xl bg-forest-100 text-forest-900 flex items-center justify-center font-bold text-lg mb-4">
              3
            </div>
            <h3 className="font-bold text-lg text-charcoal-900 mb-2">Two-Sided Handover</h3>
            <p className="text-sm text-charcoal-600 leading-relaxed">
              Pickups are scheduled within the safety window. The donor confirms collection, and the recipient inspects and confirms final delivery before recovery is recorded.
            </p>
          </div>
        </div>
      </section>

      {/* Trust & Principles */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl border border-charcoal-200 p-8 shadow-sm">
          <h3 className="text-xl font-bold text-charcoal-900 mb-6 text-center">Core Platform Commitments</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
            <div className="flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-forest-700 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-charcoal-900">Verified Organisations</h4>
                <p className="text-charcoal-600 text-xs mt-1">Admin review of registration and FSSAI credentials before active transactions.</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-forest-700 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-charcoal-900">Approximate Privacy</h4>
                <p className="text-charcoal-600 text-xs mt-1">Exact addresses and contact numbers are protected until a request is mutually accepted.</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-forest-700 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-charcoal-900">Honest Impact Metrics</h4>
                <p className="text-charcoal-600 text-xs mt-1">Separate tracking of listed vs collected vs delivered per unit. No fabricated carbon claims.</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-forest-700 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-charcoal-900">Human In The Loop</h4>
                <p className="text-charcoal-600 text-xs mt-1">No automatic dispatch without consent; both parties confirm matching proposals.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
