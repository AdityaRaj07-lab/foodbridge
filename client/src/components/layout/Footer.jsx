import React from 'react';
import { ShieldAlert, Heart, Info } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-charcoal-800 text-charcoal-200 mt-auto border-t border-charcoal-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="text-white text-base font-semibold flex items-center space-x-2">
              <span>FoodBridge Jaipur</span>
            </h3>
            <p className="mt-2 text-sm text-charcoal-300">
              Connecting verified surplus food donors with local recipient organisations in Jaipur, Rajasthan.
            </p>
            <div className="mt-3 inline-flex items-center space-x-1.5 text-xs text-amber-300 bg-charcoal-900 px-2.5 py-1 rounded border border-amber-500/30">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
              <span>Research MVP — Human Consumption Only</span>
            </div>
          </div>

          <div>
            <h4 className="text-white text-sm font-semibold uppercase tracking-wider">Quick Links</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/about" className="hover:text-accent-400 transition">About the Platform & Protocols</Link>
              </li>
              <li>
                <Link to="/browse" className="hover:text-accent-400 transition">Available Donations (Approximate)</Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-accent-400 transition">Organisation Login</Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-accent-400 transition">Register Organisation</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white text-sm font-semibold uppercase tracking-wider flex items-center space-x-1.5 text-amber-300">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>Food Safety Disclaimer</span>
            </h4>
            <p className="mt-2 text-xs text-charcoal-300 leading-relaxed">
              FoodBridge operates as a coordination and matching tool. The platform <strong>does not certify food safety or quality</strong>. Donors must submit a mandatory safety declaration, and recipients must inspect and verify food condition upon physical handover.
            </p>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-charcoal-700 flex flex-col sm:flex-row justify-between items-center text-xs text-charcoal-400 space-y-2 sm:space-y-0">
          <p>© {new Date().getFullYear()} FoodBridge MVP. Built for verified community impact in Jaipur.</p>
          <p className="text-amber-400 font-semibold text-center sm:text-right">
            FoodBridge does not certify food safety. All transfers require recipient physical inspection at handover.
          </p>
        </div>
      </div>
    </footer>
  );
}
