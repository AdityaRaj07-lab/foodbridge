import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Utensils, LogOut, LayoutDashboard, Settings, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from '../notifications/NotificationBell';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, organisation, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    navigate('/');
  };

  const getDashboardPath = () => {
    if (user?.role === 'DONOR') return '/donor';
    if (user?.role === 'RECIPIENT') return '/recipient';
    if (user?.role === 'ADMIN') return '/admin';
    return '/';
  };

  const closeMobile = () => setMobileMenuOpen(false);

  return (
    <header className="bg-forest-900 text-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo & Brand */}
          <Link
            to="/"
            onClick={closeMobile}
            className="flex items-center space-x-2 text-xl font-bold tracking-tight text-white hover:text-cream-100 transition"
          >
            <Utensils className="h-6 w-6 text-accent-500" />
            <span>
              Food<span className="text-accent-500">Bridge</span>
            </span>
            <span className="text-xs bg-forest-800 text-forest-200 px-2 py-0.5 rounded-full border border-forest-700 ml-1">
              Jaipur MVP
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex space-x-6 items-center text-sm font-medium">
            <Link
              to="/about"
              className={`hover:text-accent-400 transition ${
                location.pathname === '/about' ? 'text-accent-400 font-semibold' : 'text-cream-100'
              }`}
            >
              About & Protocols
            </Link>
            <Link
              to="/browse"
              className={`hover:text-accent-400 transition ${
                location.pathname === '/browse' ? 'text-accent-400 font-semibold' : 'text-cream-100'
              }`}
            >
              Browse Surplus
            </Link>
            <Link
              to="/analytics"
              className={`hover:text-accent-400 transition ${
                location.pathname === '/analytics' ? 'text-accent-400 font-semibold' : 'text-cream-100'
              }`}
            >
              Impact Analytics
            </Link>
            {isAuthenticated && (
              <Link
                to={getDashboardPath()}
                className={`flex items-center space-x-1.5 hover:text-accent-400 transition ${
                  location.pathname.startsWith(getDashboardPath())
                    ? 'text-accent-400 font-semibold'
                    : 'text-cream-100'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
            )}
          </nav>

          {/* Right Action Section */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {isAuthenticated ? (
              <div className="flex items-center space-x-2 sm:space-x-3">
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
                      Status:{' '}
                      <span
                        className={`font-semibold ${
                          organisation.verificationStatus === 'VERIFIED'
                            ? 'text-green-300'
                            : 'text-amber-300'
                        }`}
                      >
                        {organisation.verificationStatus}
                      </span>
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
              <div className="hidden md:flex items-center space-x-2">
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

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-cream-200 hover:text-white hover:bg-forest-800 focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer / Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-forest-950/95 border-b border-forest-800 px-4 pt-3 pb-5 space-y-3 animate-fadeIn">
          {isAuthenticated && (
            <div className="p-3 bg-forest-900 rounded-xl border border-forest-800 text-xs">
              <span className="font-bold text-white block">{organisation?.name || user?.fullName}</span>
              <span className="text-accent-400 font-semibold uppercase text-[10px]">{user?.role}</span>
            </div>
          )}

          <nav className="flex flex-col space-y-2 text-sm font-medium">
            <Link
              to="/about"
              onClick={closeMobile}
              className={`px-3 py-2 rounded-lg transition ${
                location.pathname === '/about' ? 'bg-forest-800 text-accent-400 font-bold' : 'text-cream-100 hover:bg-forest-900'
              }`}
            >
              About & Protocols
            </Link>
            <Link
              to="/browse"
              onClick={closeMobile}
              className={`px-3 py-2 rounded-lg transition ${
                location.pathname === '/browse' ? 'bg-forest-800 text-accent-400 font-bold' : 'text-cream-100 hover:bg-forest-900'
              }`}
            >
              Browse Surplus
            </Link>
            <Link
              to="/analytics"
              onClick={closeMobile}
              className={`px-3 py-2 rounded-lg transition ${
                location.pathname === '/analytics' ? 'bg-forest-800 text-accent-400 font-bold' : 'text-cream-100 hover:bg-forest-900'
              }`}
            >
              Impact Analytics
            </Link>
            {isAuthenticated && (
              <Link
                to={getDashboardPath()}
                onClick={closeMobile}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition ${
                  location.pathname.startsWith(getDashboardPath()) ? 'bg-forest-800 text-accent-400 font-bold' : 'text-cream-100 hover:bg-forest-900'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
            )}
          </nav>

          {!isAuthenticated && (
            <div className="pt-3 border-t border-forest-800 grid grid-cols-2 gap-2 text-center text-xs">
              <Link
                to="/login"
                onClick={closeMobile}
                className="py-2.5 rounded-xl font-semibold bg-forest-800 text-cream-100 border border-forest-700"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={closeMobile}
                className="py-2.5 rounded-xl font-bold bg-accent-500 text-forest-950 shadow-sm"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
