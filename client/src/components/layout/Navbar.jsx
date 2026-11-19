import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Utensils, HeartHandshake, ShieldCheck, User } from 'lucide-react';

export default function Navbar() {
  const location = useLocation();

  return (
    <header className="bg-forest-900 text-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo & Brand */}
          <Link to="/" className="flex items-center space-x-2 text-xl font-bold tracking-tight text-white hover:text-cream-100 transition">
            <Utensils className="h-6 w-6 text-accent-500" />
            <span>Food<span className="text-accent-500">Bridge</span></span>
            <span className="text-xs bg-forest-800 text-forest-200 px-2 py-0.5 rounded-full border border-forest-700 ml-1">Jaipur MVP</span>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex space-x-6 items-center text-sm font-medium">
            <Link to="/about" className={`hover:text-accent-400 transition ${location.pathname === '/about' ? 'text-accent-400 font-semibold' : 'text-cream-100'}`}>
              About & Safety
            </Link>
            <Link to="/browse" className={`hover:text-accent-400 transition ${location.pathname === '/browse' ? 'text-accent-400 font-semibold' : 'text-cream-100'}`}>
              Browse Surplus
            </Link>
          </nav>

          {/* Auth CTA buttons (Shell for Phase 1) */}
          <div className="flex items-center space-x-3">
            <Link
              to="/login"
              className="text-sm px-4 py-2 rounded-lg font-medium text-cream-100 hover:bg-forest-800 transition"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="text-sm px-4 py-2 rounded-lg font-semibold bg-accent-500 hover:bg-accent-600 text-forest-950 transition shadow-sm"
            >
              Get Started
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
