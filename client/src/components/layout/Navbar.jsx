import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Utensils, LogOut, LayoutDashboard, Shield, AlertCircle, Settings } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from '../notifications/NotificationBell';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, organisation, isAuthenticated, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const getDashboardPath = () => {
    if (user?.role === 'DONOR') return '/donor';
    if (user?.role === 'RECIPIENT') return '/recipient';
    if (user?.role === 'ADMIN') return '/admin';
    return '/';
  };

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
            <Link
              to="/about"
              className={`hover:text-accent-400 transition ${location.pathname === '/about' ? 'text-accent-400 font-semibold' : 'text-cream-100'}`}
            >
              About & Protocols
            </Link>
            <Link
              to="/browse"
              className={`hover:text-accent-400 transition ${location.pathname === '/browse' ? 'text-accent-400 font-semibold' : 'text-cream-100'}`}
            >
              Browse Surplus
            </Link>
            <Link
              to="/analytics"
              className={`hover:text-accent-400 transition ${location.pathname === '/analytics' ? 'text-accent-400 font-semibold' : 'text-cream-100'}`}
            >
              Impact Analytics
            </Link>
            {isAuthenticated && (
              <Link
                to={getDashboardPath()}
                className={`flex items-center space-x-1.5 hover:text-accent-400 transition ${location.pathname.startsWith(getDashboardPath()) ? 'text-accent-400 font-semibold' : 'text-cream-100'}`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
            )}
          </nav>

          {/* Auth Section */}
          <div className="flex items-center space-x-3">
            {isAuthenticated ? (
              <div className="flex items-center space-x-3">
                <NotificationBell />

                <div className="text-right hidden sm:block">
                  <div className="text-xs font-bold text-white flex items-center justify-end space-x-1.5">
                    <span>{organisation?.name || user?.fullName}</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] uppercase font-bold bg-forest-800 text-accent-400 border border-forest-700">
                      {user.role}
                    </span>
                  </div>
                  {organisation && (
                    <div className="text-[11px] text-cream-200">
                      Status: <span className={`font-semibold ${organisation.verificationStatus === 'VERIFIED' ? 'text-green-300' : 'text-amber-300'}`}>{organisation.verificationStatus}</span>
                    </div>
                  )}
                </div>

                <Link
                  to="/profile"
                  title="Profile & Settings"
                  className="p-2 rounded-xl text-cream-200 hover:text-white hover:bg-forest-800 transition"
                >
                  <Settings className="w-4 h-4" />
                </Link>

                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className="p-2 rounded-xl text-cream-200 hover:text-white hover:bg-forest-800 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="text-xs sm:text-sm px-3.5 py-2 rounded-xl font-medium text-cream-100 hover:bg-forest-800 transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="text-xs sm:text-sm px-3.5 py-2 rounded-xl font-semibold bg-accent-500 hover:bg-accent-600 text-forest-950 transition shadow-sm"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
