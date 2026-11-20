import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Utensils, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { user } = await login(email, password);
      if (from) {
        navigate(from, { replace: true });
      } else {
        if (user.role === 'DONOR') navigate('/donor', { replace: true });
        else if (user.role === 'RECIPIENT') navigate('/recipient', { replace: true });
        else if (user.role === 'ADMIN') navigate('/admin', { replace: true });
        else navigate('/', { replace: true });
      }
    } catch (err) {
      const errMsg = err.response?.data?.error?.message || 'Login failed. Please verify your credentials.';
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 px-4 sm:px-6">
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-charcoal-200">
        <div className="text-center mb-6">
          <div className="inline-flex p-3 rounded-full bg-forest-100 text-forest-900 mb-3">
            <Utensils className="w-6 h-6 text-accent-600" />
          </div>
          <h1 className="text-2xl font-bold text-charcoal-900">Sign in to FoodBridge</h1>
          <p className="text-xs text-charcoal-500 mt-1">Jaipur Surplus Recovery Platform</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start space-x-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-charcoal-700 uppercase tracking-wider mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@organisation.org"
              className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 focus:outline-none focus:ring-2 focus:ring-forest-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal-700 uppercase tracking-wider mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-300 focus:outline-none focus:ring-2 focus:ring-forest-800 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl font-bold bg-forest-900 text-white hover:bg-forest-800 transition disabled:opacity-50 flex items-center justify-center space-x-2 shadow-sm mt-2"
          >
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-charcoal-200 text-center text-xs text-charcoal-600">
          <span>New organisation? </span>
          <Link to="/register" className="font-semibold text-forest-800 hover:text-forest-950 underline">
            Register here
          </Link>
        </div>
      </div>
    </div>
  );
}
