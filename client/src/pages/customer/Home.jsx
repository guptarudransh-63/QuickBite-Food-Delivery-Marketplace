import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  Star,
  Clock,
  Bike,
  Sparkles,
  Search,
  SlidersHorizontal,
  Flame,
  Percent,
  CheckCircle2
} from 'lucide-react';

const CATEGORIES = [
  { name: 'All', icon: '🍽️' },
  { name: 'Burgers', icon: '🍔' },
  { name: 'Pizza', icon: '🍕' },
  { name: 'Sushi', icon: '🍣' },
  { name: 'Ramen', icon: '🍜' },
  { name: 'American', icon: '🍟' },
  { name: 'Italian', icon: '🍝' },
  { name: 'Asian', icon: '🥢' }
];

export const Home = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('rating'); // rating, delivery_time, delivery_fee
  const [searchParams] = useSearchParams();
  const { selectedAddress } = useAuth();

  const searchQuery = searchParams.get('search') || '';

  useEffect(() => {
    fetchRestaurants();
    fetchPromotions();
  }, [selectedCategory, sortBy, searchQuery]);

  const fetchRestaurants = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      if (selectedCategory !== 'All') params.set('cuisine', selectedCategory);
      if (sortBy) params.set('sort', sortBy);

      const data = await api.get(`/restaurants?${params.toString()}`);
      if (data.success) {
        setRestaurants(data.restaurants);
      }
    } catch (err) {
      console.error('Error fetching restaurants:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPromotions = async () => {
    try {
      const data = await api.get('/promotions/active');
      if (data.success) {
        setPromotions(data.promotions);
      }
    } catch (err) {
      // ignore
    }
  };

  return (
    <div className="min-h-screen pb-16">
      {/* Hero Banner */}
      <div className="relative bg-gradient-to-r from-slate-900 via-slate-800 to-amber-950 text-white py-12 px-4 sm:px-6 lg:px-8 overflow-hidden shadow-sm">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:16px_16px]"></div>
        <div className="relative max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-semibold border border-brand-500/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>DoorDash-grade on-demand delivery</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
              Delicious meals from <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-500 to-amber-400">
                your favorite spots
              </span>, delivered fast.
            </h1>
            <p className="text-sm sm:text-base text-slate-300">
              Delivering to <span className="text-white font-bold underline decoration-brand-500 decoration-2">{selectedAddress?.street || 'your address'}</span> in New York.
            </p>
          </div>

          {/* Quick Stats Pill */}
          <div className="grid grid-cols-2 gap-3 w-full md:w-auto">
            <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 text-center">
              <span className="text-2xl font-black text-brand-400">20-30m</span>
              <p className="text-xs text-slate-300 font-medium">Avg Delivery Time</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 text-center">
              <span className="text-2xl font-black text-amber-400">4.9 ★</span>
              <p className="text-xs text-slate-300 font-medium">Customer Rating</p>
            </div>
          </div>
        </div>
      </div>

      {/* Promos / Deals Row */}
      {promotions.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
          <div className="flex items-center gap-2 mb-3">
            <Percent className="w-4 h-4 text-brand-600" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-800">Special Offers</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {promotions.map((promo) => (
              <div
                key={promo._id}
                className="p-3.5 rounded-2xl bg-gradient-to-r from-orange-500/10 via-amber-500/5 to-transparent border border-orange-200/80 flex items-center justify-between shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs bg-brand-600 text-white px-2 py-0.5 rounded-md">
                      {promo.code}
                    </span>
                    <span className="text-xs font-extrabold text-slate-900">
                      {promo.discountType === 'percentage' ? `${promo.discountValue}% OFF` : `$${(promo.discountValue / 100).toFixed(2)} OFF`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 line-clamp-1">{promo.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Categories & Filter Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          {/* Categories Carousel */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.name}
                onClick={() => setSelectedCategory(cat.name)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap shadow-xs ${
                  selectedCategory === cat.name
                    ? 'bg-slate-900 text-white shadow-md'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
              </button>
            ))}
          </div>

          {/* Sort Buttons */}
          <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Sort:
            </span>
            <button
              onClick={() => setSortBy('rating')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                sortBy === 'rating' ? 'bg-brand-100 text-brand-900 font-bold' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Highest Rated
            </button>
            <button
              onClick={() => setSortBy('delivery_time')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                sortBy === 'delivery_time' ? 'bg-brand-100 text-brand-900 font-bold' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Fastest
            </button>
            <button
              onClick={() => setSortBy('delivery_fee')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                sortBy === 'delivery_fee' ? 'bg-brand-100 text-brand-900 font-bold' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Lowest Fee
            </button>
          </div>
        </div>

        {/* Restaurant Cards Grid */}
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-extrabold text-slate-900">
              {searchQuery ? `Results for "${searchQuery}"` : 'Featured Restaurants Nearby'}
            </h2>
            <span className="text-xs font-semibold text-slate-500">{restaurants.length} spots</span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-white rounded-2xl h-72 animate-pulse border border-slate-200" />
              ))}
            </div>
          ) : restaurants.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
              <p className="text-sm font-bold text-slate-700">No restaurants found matching your criteria</p>
              <button
                onClick={() => {
                  setSelectedCategory('All');
                  setSortBy('rating');
                }}
                className="mt-3 text-xs font-bold text-brand-600 hover:underline"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {restaurants.map((rest) => (
                <Link
                  key={rest._id}
                  to={`/restaurant/${rest.slug || rest._id}`}
                  className="group bg-white rounded-2xl border border-slate-200/90 hover:border-slate-300 shadow-sm hover:shadow-xl transition-all duration-200 overflow-hidden flex flex-col"
                >
                  {/* Banner Image */}
                  <div className="relative h-48 bg-slate-100 overflow-hidden">
                    <img
                      src={rest.bannerUrl}
                      alt={rest.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {/* Operating Status Badge */}
                    {!rest.isAcceptingOrders && (
                      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center">
                        <span className="bg-rose-600 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                          Currently Closed
                        </span>
                      </div>
                    )}
                    {/* Delivery Time Pill */}
                    <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-lg shadow-md flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <Clock className="w-3.5 h-3.5 text-brand-600" />
                      <span>{rest.prepTimeEstimateMinutes}-{rest.prepTimeEstimateMinutes + 10} min</span>
                    </div>
                  </div>

                  {/* Body Info */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-extrabold text-base text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-1">
                          {rest.name}
                        </h3>
                        {/* Rating */}
                        <div className="flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/60 text-xs font-extrabold text-amber-800 shrink-0">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          <span>{rest.ratingAverage?.toFixed(1) || '4.8'}</span>
                          <span className="text-[10px] text-amber-600/80">({rest.ratingCount})</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                        {rest.cuisines?.join(' • ')} • {rest.priceTier || '$$'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-600 mt-4 pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-1">
                        <Bike className="w-3.5 h-3.5 text-slate-400" />
                        <span>${((rest.deliveryFeeCents || 0) / 100).toFixed(2)} delivery</span>
                      </div>
                      <span className="text-slate-400 font-mono text-[11px]">
                        Min ${(rest.minOrderCents / 100).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
