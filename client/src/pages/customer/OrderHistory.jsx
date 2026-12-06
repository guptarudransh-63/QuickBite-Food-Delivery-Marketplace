import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api/client.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { useCart } from '../../context/CartContext.jsx';
import {
  ShoppingBag,
  Clock,
  ArrowRight,
  RotateCcw,
  Star,
  CheckCircle2,
  X
} from 'lucide-react';

export const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewOrder, setReviewOrder] = useState(null);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const { refreshCart, setIsCartOpen } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const data = await api.get('/orders/my');
      if (data.success) {
        setOrders(data.orders);
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleReorder = async (orderId) => {
    try {
      const data = await api.post(`/orders/${orderId}/reorder`);
      if (data.success) {
        await refreshCart();
        setIsCartOpen(true);
      }
    } catch (err) {
      alert(err.message || 'Could not reorder');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewOrder) return;
    try {
      setReviewSubmitting(true);
      const data = await api.post('/reviews', {
        orderId: reviewOrder._id,
        rating,
        comment: reviewComment
      });
      if (data.success) {
        setReviewOrder(null);
        setReviewComment('');
        fetchOrders();
      }
    } catch (err) {
      alert(err.message || 'Error submitting review');
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Your Orders</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Track active deliveries, reorder previous favorites, and rate your meals.
          </p>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-40 bg-white rounded-2xl animate-pulse border border-slate-200" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 text-brand-600 flex items-center justify-center mx-auto">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="text-base font-bold text-slate-800">No orders placed yet</h2>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              When you place an order, you'll be able to track live courier progress, view receipts, and reorder from here.
            </p>
            <Link
              to="/"
              className="inline-block mt-2 px-6 py-2.5 bg-brand-600 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/20"
            >
              Browse Restaurants
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const isActive = !['delivered', 'cancelled', 'refunded'].includes(order.status);

              return (
                <div
                  key={order._id}
                  className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:border-slate-300 transition-all space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <img
                        src={order.restaurant?.logoUrl || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=200&q=80'}
                        alt={order.restaurant?.name}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                      />
                      <div>
                        <Link
                          to={`/restaurant/${order.restaurant?.slug || order.restaurant?._id}`}
                          className="font-extrabold text-sm text-slate-900 hover:text-brand-600 transition-colors"
                        >
                          {order.restaurant?.name || 'Restaurant'}
                        </Link>
                        <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                          #{order.orderNumber} • {new Date(order.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <StatusBadge status={order.status} />
                      <span className="font-extrabold text-sm text-slate-900 ml-1">
                        ${(order.pricingSnapshot?.totalCents / 100).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Items Summary */}
                  <div className="text-xs text-slate-600 space-y-1">
                    {order.items?.map((item, i) => (
                      <div key={i} className="flex justify-between">
                        <span>{item.quantity}x {item.name}</span>
                        <span className="text-slate-400">${(item.itemTotalCents / 100).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Actions Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      {isActive && (
                        <Link
                          to={`/orders/${order._id}/track`}
                          className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 transition-transform active:scale-95"
                        >
                          <span>Track Live Delivery</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}

                      {!isActive && (
                        <Link
                          to={`/orders/${order._id}/track`}
                          className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                        >
                          View Receipt
                        </Link>
                      )}

                      <button
                        onClick={() => handleReorder(order._id)}
                        className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                        <span>Reorder</span>
                      </button>
                    </div>

                    {order.status === 'delivered' && !order.hasReview && (
                      <button
                        onClick={() => setReviewOrder(order)}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200 flex items-center gap-1"
                      >
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        <span>Write Review</span>
                      </button>
                    )}

                    {order.hasReview && (
                      <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Reviewed
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Write Review Modal */}
      {reviewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-extrabold text-slate-900">
                Rate {reviewOrder.restaurant?.name}
              </h3>
              <button
                onClick={() => setReviewOrder(null)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Overall Rating</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      className="p-1 text-slate-300 hover:text-amber-500 transition-colors"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          rating >= star ? 'fill-amber-500 text-amber-500' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Your Feedback</label>
                <textarea
                  placeholder="How was the food, temperature, and packaging?"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-brand-500 outline-none"
                  required
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewOrder(null)}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-md shadow-brand-500/20 disabled:opacity-50"
                >
                  {reviewSubmitting ? 'Submitting...' : 'Post Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
