import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useCart } from '../../context/CartContext.jsx';
import { CustomizationModal } from '../../components/CustomizationModal.jsx';
import {
  Star,
  Clock,
  Bike,
  Info,
  Search,
  Plus,
  MapPin,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export const RestaurantDetail = () => {
  const { id } = useParams();
  const { addItem } = useCart();
  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('menu'); // menu, reviews, info
  const [menuSearch, setMenuSearch] = useState('');
  const [selectedItemForModal, setSelectedItemForModal] = useState(null);

  useEffect(() => {
    fetchRestaurantDetail();
  }, [id]);

  const fetchRestaurantDetail = async () => {
    try {
      setLoading(true);
      const data = await api.get(`/restaurants/${id}`);
      if (data.success) {
        setRestaurant(data.restaurant);
        setMenu(data.menu);
      }

      // Fetch reviews
      const restId = data.restaurant?._id || id;
      const reviewData = await api.get(`/reviews/restaurant/${restId}`);
      if (reviewData.success) {
        setReviews(reviewData.reviews);
      }
    } catch (err) {
      console.error('Error fetching restaurant details:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCustomization = (dish) => {
    setSelectedItemForModal(dish);
  };

  const handleAddToCart = async (customizedItem) => {
    await addItem(customizedItem);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="h-64 bg-slate-200 rounded-3xl animate-pulse mb-6" />
        <div className="h-10 bg-slate-200 rounded-xl w-64 animate-pulse mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 4].map((n) => (
            <div key={n} className="h-32 bg-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">Restaurant Not Found</h2>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20">
      {/* Restaurant Banner Hero */}
      <div className="relative h-64 sm:h-80 w-full bg-slate-900 overflow-hidden">
        <img
          src={restaurant.bannerUrl}
          alt={restaurant.name}
          className="w-full h-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

        {/* Floating Info Overlay */}
        <div className="absolute bottom-6 left-4 right-4 max-w-7xl mx-auto flex items-end justify-between">
          <div className="flex items-center gap-4">
            <img
              src={restaurant.logoUrl}
              alt={restaurant.name}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white shadow-xl bg-white"
            />
            <div className="text-white space-y-1">
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight drop-shadow-md">
                {restaurant.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 font-medium line-clamp-1">
                {restaurant.cuisines?.join(' • ')} • {restaurant.priceTier} • {restaurant.address?.street}, {restaurant.address?.city}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Details Bar */}
      <div className="bg-white border-b border-slate-200 sticky top-16 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6 text-xs sm:text-sm font-semibold text-slate-700">
            <div className="flex items-center gap-1.5 text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
              <span className="font-bold">{restaurant.ratingAverage?.toFixed(1) || '4.8'}</span>
              <span className="text-xs text-amber-700">({restaurant.ratingCount} reviews)</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-brand-600" />
              <span>{restaurant.prepTimeEstimateMinutes}-{restaurant.prepTimeEstimateMinutes + 10} min</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Bike className="w-4 h-4 text-slate-500" />
              <span>${((restaurant.deliveryFeeCents || 0) / 100).toFixed(2)} delivery</span>
            </div>

            <div className="hidden sm:inline text-slate-400">|</div>

            <span className="hidden sm:inline text-slate-500 font-normal">
              Min order: ${(restaurant.minOrderCents / 100).toFixed(2)}
            </span>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('menu')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === 'menu' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Menu
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === 'reviews' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Reviews ({reviews.length})
            </button>
          </div>
        </div>
      </div>

      {/* Main Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {activeTab === 'menu' && (
          <div>
            {/* Search in Menu */}
            <div className="max-w-md mb-8">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder={`Search dishes in ${restaurant.name}...`}
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-full focus:border-brand-500 outline-none"
                />
              </div>
            </div>

            {/* Menu Categories & Items */}
            <div className="space-y-10">
              {menu.map((category) => {
                const filteredItems = category.items.filter((item) =>
                  !menuSearch || item.name.toLowerCase().includes(menuSearch.toLowerCase()) ||
                  item.description?.toLowerCase().includes(menuSearch.toLowerCase())
                );

                if (filteredItems.length === 0) return null;

                return (
                  <div key={category._id} className="scroll-mt-32">
                    <div className="mb-4">
                      <h2 className="text-xl font-extrabold text-slate-900">{category.name}</h2>
                      {category.description && (
                        <p className="text-xs text-slate-500 mt-0.5">{category.description}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredItems.map((dish) => (
                        <div
                          key={dish._id}
                          onClick={() => dish.isAvailable && handleOpenCustomization(dish)}
                          className={`p-4 rounded-2xl border transition-all flex justify-between gap-4 bg-white shadow-xs ${
                            dish.isAvailable
                              ? 'border-slate-200/90 hover:border-slate-300 hover:shadow-md cursor-pointer'
                              : 'border-slate-200 opacity-60 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex-1 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-bold text-sm text-slate-900 line-clamp-1">{dish.name}</h3>
                                {!dish.isAvailable && (
                                  <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded">
                                    Sold Out
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                                {dish.description}
                              </p>
                            </div>

                            <div className="flex items-center justify-between mt-3">
                              <span className="font-extrabold text-sm text-slate-900">
                                ${(dish.basePriceCents / 100).toFixed(2)}
                              </span>
                              {dish.customizationGroups?.length > 0 && (
                                <span className="text-[11px] font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full">
                                  Customizable
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Image */}
                          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                            <img
                              src={dish.imageUrl}
                              alt={dish.name}
                              className="w-full h-full object-cover"
                            />
                            {dish.isAvailable && (
                              <button
                                className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-white/95 text-slate-900 shadow-md flex items-center justify-center hover:bg-brand-600 hover:text-white transition-colors"
                                title="Add to cart"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Reviews Tab */}
        {activeTab === 'reviews' && (
          <div className="max-w-3xl space-y-4">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Customer Reviews</h2>
            {reviews.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-xs">
                No reviews yet. Be the first to order and leave a review!
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev._id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-xs">
                        {rev.customer?.name?.[0] || 'C'}
                      </div>
                      <span className="text-xs font-bold text-slate-900">{rev.customer?.name}</span>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-bold text-amber-700">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      <span>{rev.rating}.0</span>
                    </div>
                  </div>
                  {rev.comment && <p className="text-xs text-slate-700">{rev.comment}</p>}
                  <p className="text-[10px] text-slate-400">
                    {new Date(rev.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Customization Modal */}
      <CustomizationModal
        item={selectedItemForModal}
        isOpen={Boolean(selectedItemForModal)}
        onClose={() => setSelectedItemForModal(null)}
        onAddToCart={handleAddToCart}
      />
    </div>
  );
};
