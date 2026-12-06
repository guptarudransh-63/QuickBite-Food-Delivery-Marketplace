import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import {
  ShoppingBag,
  MapPin,
  ChevronDown,
  User,
  LogOut,
  UtensilsCrossed,
  Bike,
  ShieldAlert,
  Search,
  Sparkles
} from 'lucide-react';

export const Navbar = ({ onOpenAddressModal }) => {
  const { user, selectedAddress, logout, quickDemoLogin } = useAuth();
  const { totalItemCount, setIsCartOpen } = useCart();
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [roleSwitcherOpen, setRoleSwitcherOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleDemoSwitch = async (roleKey) => {
    setRoleSwitcherOpen(false);
    await quickDemoLogin(roleKey);
    if (roleKey === 'burger_owner' || roleKey === 'pizza_owner' || roleKey === 'sushi_owner') {
      navigate('/restaurant-dashboard');
    } else if (roleKey === 'driver') {
      navigate('/delivery-dashboard');
    } else if (roleKey === 'admin') {
      navigate('/admin-dashboard');
    } else {
      navigate('/');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Logo & Brand */}
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-amber-500 flex items-center justify-center text-white shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-extrabold tracking-tight text-slate-900 group-hover:text-brand-600 transition-colors">
                  Quick<span className="text-brand-600">Bite</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 -mt-1">
                  Food Delivery
                </span>
              </div>
            </Link>

            {/* Address Selector Pill */}
            <button
              onClick={onOpenAddressModal}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 text-xs font-medium text-slate-700 transition-colors border border-slate-200"
            >
              <MapPin className="w-3.5 h-3.5 text-brand-600" />
              <div className="flex items-center gap-1 max-w-[200px] truncate">
                <span className="font-semibold text-slate-900">{selectedAddress?.title || 'Deliver to'}:</span>
                <span className="truncate text-slate-600">{selectedAddress?.street || 'Select Address'}</span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
            </button>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="hidden sm:flex flex-1 max-w-md mx-2">
            <div className="relative w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search food, groceries, drinks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-100 focus:bg-white border border-transparent focus:border-brand-500 rounded-full outline-none transition-all placeholder:text-slate-400 text-slate-800"
              />
            </div>
          </form>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            {/* Demo Switcher Quick Menu */}
            <div className="relative">
              <button
                onClick={() => setRoleSwitcherOpen(!roleSwitcherOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold border border-amber-200 shadow-sm transition-colors"
                title="Switch between demo roles"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span className="hidden lg:inline">Demo Switcher</span>
                <ChevronDown className="w-3 h-3 text-amber-600" />
              </button>

              {roleSwitcherOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-3 py-1.5 border-b border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Instant Role Login</p>
                  </div>
                  <button
                    onClick={() => handleDemoSwitch('customer')}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span>👤 Customer (Sarah)</span>
                    <span className="text-[10px] text-slate-400 font-mono">customer</span>
                  </button>
                  <button
                    onClick={() => handleDemoSwitch('burger_owner')}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span>🍔 Burger Owner (Chef Marcus)</span>
                    <span className="text-[10px] text-slate-400 font-mono">owner</span>
                  </button>
                  <button
                    onClick={() => handleDemoSwitch('pizza_owner')}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span>🍕 Pizza Owner (Marco)</span>
                    <span className="text-[10px] text-slate-400 font-mono">owner</span>
                  </button>
                  <button
                    onClick={() => handleDemoSwitch('driver')}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span>🚴 Driver (Alex Rivera)</span>
                    <span className="text-[10px] text-slate-400 font-mono">driver</span>
                  </button>
                  <button
                    onClick={() => handleDemoSwitch('admin')}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span>🛡️ Platform Admin</span>
                    <span className="text-[10px] text-slate-400 font-mono">admin</span>
                  </button>
                </div>
              )}
            </div>

            {/* Dashboard Quick Links based on roles */}
            {user?.roles?.includes('restaurant_owner') && (
              <Link
                to="/restaurant-dashboard"
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-brand-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <UtensilsCrossed className="w-3.5 h-3.5 text-brand-600" />
                <span>Kitchen</span>
              </Link>
            )}

            {user?.roles?.includes('delivery_partner') && (
              <Link
                to="/delivery-dashboard"
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-brand-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <Bike className="w-3.5 h-3.5 text-brand-600" />
                <span>Driver Portal</span>
              </Link>
            )}

            {user?.roles?.includes('admin') && (
              <Link
                to="/admin-dashboard"
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-brand-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-brand-600" />
                <span>Admin</span>
              </Link>
            )}

            {/* Cart Flyout Trigger */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm transition-transform active:scale-95 shadow-sm"
              aria-label="View shopping cart"
            >
              <ShoppingBag className="w-4 h-4 text-brand-500" />
              <span className="hidden sm:inline font-semibold">Cart</span>
              {totalItemCount > 0 && (
                <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold bg-brand-600 text-white rounded-full">
                  {totalItemCount}
                </span>
              )}
            </button>

            {/* User Profile / Auth */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-full hover:bg-slate-100 transition-colors"
                >
                  <img
                    src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&q=80'}
                    alt={user.name}
                    className="w-8 h-8 rounded-full object-cover border border-slate-300"
                  />
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 hidden sm:inline" />
                </button>

                {profileDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                      <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    </div>
                    <Link
                      to="/orders"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      Orders & Receipts
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      Profile & Addresses
                    </Link>
                    {user.roles.includes('restaurant_owner') && (
                      <Link
                        to="/restaurant-dashboard"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 font-medium text-brand-600"
                      >
                        Kitchen Dashboard
                      </Link>
                    )}
                    {user.roles.includes('delivery_partner') && (
                      <Link
                        to="/delivery-dashboard"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 font-medium text-brand-600"
                      >
                        Delivery Driver Portal
                      </Link>
                    )}
                    {user.roles.includes('admin') && (
                      <Link
                        to="/admin-dashboard"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 font-medium text-purple-600"
                      >
                        Platform Admin
                      </Link>
                    )}
                    <div className="border-t border-slate-100 my-1"></div>
                    <button
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        logout();
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3 py-1.5 text-sm font-semibold text-slate-700 hover:text-slate-900 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 text-sm font-bold bg-brand-600 hover:bg-brand-700 text-white rounded-full transition-colors shadow-sm"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
