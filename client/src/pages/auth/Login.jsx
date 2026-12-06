import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { UtensilsCrossed, Sparkles, ArrowRight } from 'lucide-react';

export const Login = () => {
  const { login, quickDemoLogin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async (roleKey) => {
    try {
      setLoading(true);
      setError('');
      await quickDemoLogin(roleKey);
      if (roleKey === 'burger_owner' || roleKey === 'pizza_owner') {
        navigate('/restaurant-dashboard');
      } else if (roleKey === 'driver') {
        navigate('/delivery-dashboard');
      } else if (roleKey === 'admin') {
        navigate('/admin-dashboard');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200/90 p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-amber-500 text-white flex items-center justify-center mx-auto shadow-md shadow-brand-500/20">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Welcome Back</h1>
          <p className="text-xs text-slate-500">Sign in to your QuickBite account</p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              placeholder="you@quickbite.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:border-brand-500 outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:border-brand-500 outline-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs shadow-md shadow-brand-500/20 flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* 1-Click Demo Logins */}
        <div className="pt-4 border-t border-slate-100 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/60 justify-center">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>1-Click Demo Accounts</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => handleDemo('customer')}
              className="p-2 border border-slate-200 hover:border-brand-500 hover:bg-brand-50/50 rounded-xl text-left font-medium text-slate-700 transition-colors"
            >
              👤 Customer
            </button>
            <button
              onClick={() => handleDemo('burger_owner')}
              className="p-2 border border-slate-200 hover:border-brand-500 hover:bg-brand-50/50 rounded-xl text-left font-medium text-slate-700 transition-colors"
            >
              🍔 Burger Kitchen
            </button>
            <button
              onClick={() => handleDemo('driver')}
              className="p-2 border border-slate-200 hover:border-brand-500 hover:bg-brand-50/50 rounded-xl text-left font-medium text-slate-700 transition-colors"
            >
              🚴 Courier Partner
            </button>
            <button
              onClick={() => handleDemo('admin')}
              className="p-2 border border-slate-200 hover:border-brand-500 hover:bg-brand-50/50 rounded-xl text-left font-medium text-slate-700 transition-colors"
            >
              🛡️ Platform Admin
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500">
          Don't have an account?{' '}
          <Link to="/register" className="font-bold text-brand-600 hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
};
