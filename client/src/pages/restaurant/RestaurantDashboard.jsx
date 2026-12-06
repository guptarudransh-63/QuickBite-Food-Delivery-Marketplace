import React, { useState, useEffect } from 'react';
import { api } from '../../api/client.js';
import { useSocket } from '../../context/SocketContext.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import {
  UtensilsCrossed,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  BellRing,
  PauseCircle,
  PlayCircle,
  Plus,
  BarChart3,
  BookOpen,
  DollarSign
} from 'lucide-react';

export const RestaurantDashboard = () => {
  const { socket, joinRestaurantRoom } = useSocket();
  const [restaurants, setRestaurants] = useState([]);
  const [activeRestaurant, setActiveRestaurant] = useState(null);
  const [orders, setOrders] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [activeTab, setActiveTab] = useState('orders'); // orders, menu, analytics
  const [loading, setLoading] = useState(true);
  const [prepModalOrder, setPrepModalOrder] = useState(null);
  const [prepMinutes, setPrepMinutes] = useState(25);
  const [rejectModalOrder, setRejectModalOrder] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // Menu items state
  const [menuData, setMenuData] = useState([]);

  useEffect(() => {
    fetchManagedRestaurants();
  }, []);

  useEffect(() => {
    if (activeRestaurant) {
      fetchOrders();
      fetchAnalytics();
      fetchMenu();
      joinRestaurantRoom(activeRestaurant._id);
    }

    if (socket && activeRestaurant) {
      socket.on('restaurant_order_updated', () => {
        fetchOrders();
        fetchAnalytics();
      });

      socket.on('new_order_placed', () => {
        fetchOrders();
        fetchAnalytics();
      });
    }

    return () => {
      if (socket) {
        socket.off('restaurant_order_updated');
        socket.off('new_order_placed');
      }
    };
  }, [activeRestaurant, socket]);

  const fetchManagedRestaurants = async () => {
    try {
      setLoading(true);
      const data = await api.get('/restaurants/my/managed');
      if (data.success && data.restaurants.length > 0) {
        setRestaurants(data.restaurants);
        setActiveRestaurant(data.restaurants[0]);
      }
    } catch (err) {
      console.error('Error fetching restaurants:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchOrders = async () => {
    if (!activeRestaurant) return;
    try {
      const data = await api.get(`/orders/restaurant/${activeRestaurant._id}`);
      if (data.success) {
        setOrders(data.orders);
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
    }
  };

  const fetchAnalytics = async () => {
    if (!activeRestaurant) return;
    try {
      const data = await api.get(`/restaurants/${activeRestaurant._id}/analytics`);
      if (data.success) {
        setAnalytics(data.analytics);
      }
    } catch (err) {
      console.error('Error fetching analytics:', err);
    }
  };

  const fetchMenu = async () => {
    if (!activeRestaurant) return;
    try {
      const data = await api.get(`/restaurants/${activeRestaurant._id}`);
      if (data.success) {
        setMenuData(data.menu || []);
      }
    } catch (err) {
      console.error('Error fetching menu:', err);
    }
  };

  const handleToggleAccepting = async () => {
    if (!activeRestaurant) return;
    try {
      const data = await api.put(`/restaurants/${activeRestaurant._id}`, {
        isAcceptingOrders: !activeRestaurant.isAcceptingOrders
      });
      if (data.success) {
        setActiveRestaurant(data.restaurant);
      }
    } catch (err) {
      alert(err.message || 'Error updating status');
    }
  };

  const handleAcceptOrder = async () => {
    if (!prepModalOrder) return;
    try {
      await api.put(`/orders/${prepModalOrder._id}/accept`, { prepTimeMinutes: prepMinutes });
      setPrepModalOrder(null);
      fetchOrders();
    } catch (err) {
      alert(err.message || 'Error accepting order');
    }
  };

  const handleRejectOrder = async () => {
    if (!rejectModalOrder) return;
    try {
      await api.put(`/orders/${rejectModalOrder._id}/reject`, { reason: rejectReason });
      setRejectModalOrder(null);
      setRejectReason('');
      fetchOrders();
    } catch (err) {
      alert(err.message || 'Error rejecting order');
    }
  };

  const handleMarkPreparing = async (orderId) => {
    try {
      await api.put(`/orders/${orderId}/preparing`);
      fetchOrders();
    } catch (err) {
      alert(err.message || 'Error updating order');
    }
  };

  const handleMarkReady = async (orderId) => {
    try {
      await api.put(`/orders/${orderId}/ready`);
      fetchOrders();
    } catch (err) {
      alert(err.message || 'Error updating order');
    }
  };

  const handleToggleItemAvailability = async (itemId) => {
    try {
      await api.patch(`/restaurants/items/${itemId}/availability`);
      fetchMenu();
    } catch (err) {
      alert(err.message || 'Error toggling availability');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-20 bg-white rounded-3xl animate-pulse mb-6" />
        <div className="grid grid-cols-3 gap-6">
          {[1, 2, 3].map(n => <div key={n} className="h-64 bg-white rounded-3xl animate-pulse" />)}
        </div>
      </div>
    );
  }

  if (restaurants.length === 0) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 bg-amber-100 text-brand-600 rounded-2xl flex items-center justify-center mx-auto">
          <UtensilsCrossed className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">No Restaurant Registered</h2>
        <p className="text-xs text-slate-500">
          You don't currently have restaurant manager access. Use the Demo Switcher in the navbar to test as Chef Marcus (Burger Owner) or Marco (Pizza Owner).
        </p>
      </div>
    );
  }

  // Group orders by pipeline stage
  const newOrders = orders.filter(o => o.status === 'placed');
  const acceptedOrders = orders.filter(o => o.status === 'accepted');
  const preparingOrders = orders.filter(o => o.status === 'preparing');
  const readyOrders = orders.filter(o => ['ready_for_pickup', 'delivery_assigned'].includes(o.status));
  const enRouteOrders = orders.filter(o => ['picked_up', 'on_the_way'].includes(o.status));
  const completedOrders = orders.filter(o => ['delivered', 'cancelled', 'refunded'].includes(o.status));

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header & Restaurant Switcher */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={activeRestaurant?.logoUrl}
              alt={activeRestaurant?.name}
              className="w-14 h-14 rounded-2xl object-cover border border-slate-200"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-slate-900">{activeRestaurant?.name}</h1>
                <button
                  onClick={handleToggleAccepting}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold flex items-center gap-1 border transition-colors ${
                    activeRestaurant?.isAcceptingOrders
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {activeRestaurant?.isAcceptingOrders ? (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Accepting Orders
                    </>
                  ) : (
                    <>
                      <PauseCircle className="w-3 h-3" />
                      Paused
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Kitchen Operations & Order Fulfillment Hub
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('orders')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                activeTab === 'orders' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>Live Orders ({orders.filter(o => !['delivered', 'cancelled', 'refunded'].includes(o.status)).length})</span>
            </button>
            <button
              onClick={() => setActiveTab('menu')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                activeTab === 'menu' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Menu & Availability (86)</span>
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                activeTab === 'analytics' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Sales & Analytics</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Live Orders Board */}
        {activeTab === 'orders' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Column 1: Incoming New Orders */}
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-xs font-extrabold uppercase tracking-wider text-rose-600 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  New Incoming ({newOrders.length})
                </span>
              </div>

              {newOrders.length === 0 ? (
                <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-slate-200 text-xs text-slate-400">
                  No new orders waiting
                </div>
              ) : (
                newOrders.map((order) => (
                  <div key={order._id} className="bg-white rounded-2xl p-4 border-2 border-rose-400 shadow-md space-y-3 animate-in zoom-in-95">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 font-mono">#{order.orderNumber}</span>
                      <span className="text-xs font-bold text-slate-900">${(order.pricingSnapshot?.subtotalCents / 100).toFixed(2)}</span>
                    </div>

                    <div className="text-xs text-slate-700 space-y-1">
                      {order.items?.map((item, i) => (
                        <div key={i} className="font-medium">
                          {item.quantity}x {item.name}
                          {item.selectedOptions?.length > 0 && (
                            <p className="text-[10px] text-slate-500 pl-2">
                              {item.selectedOptions.map(o => o.optionName).join(', ')}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-2 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => setRejectModalOrder(order)}
                        className="flex-1 py-2 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => setPrepModalOrder(order)}
                        className="flex-1 py-2 px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm transition-colors"
                      >
                        Accept Order
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Column 2: In Preparation */}
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-600 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  Kitchen Prep ({acceptedOrders.length + preparingOrders.length})
                </span>
              </div>

              {[...acceptedOrders, ...preparingOrders].length === 0 ? (
                <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-slate-200 text-xs text-slate-400">
                  Kitchen is clear
                </div>
              ) : (
                [...acceptedOrders, ...preparingOrders].map((order) => (
                  <div key={order._id} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 font-mono">#{order.orderNumber}</span>
                      <StatusBadge status={order.status} />
                    </div>

                    <div className="text-xs text-slate-700 space-y-1">
                      {order.items?.map((item, i) => (
                        <div key={i} className="font-medium">
                          {item.quantity}x {item.name}
                          {item.selectedOptions?.length > 0 && (
                            <p className="text-[10px] text-slate-500 pl-2">
                              {item.selectedOptions.map(o => o.optionName).join(', ')}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                      {order.status === 'accepted' ? (
                        <button
                          onClick={() => handleMarkPreparing(order._id)}
                          className="w-full py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors"
                        >
                          Start Cooking
                        </button>
                      ) : (
                        <button
                          onClick={() => handleMarkReady(order._id)}
                          className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Ready For Pickup</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Column 3: Ready & En Route */}
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Ready / Courier En Route ({readyOrders.length + enRouteOrders.length})
                </span>
              </div>

              {[...readyOrders, ...enRouteOrders].length === 0 ? (
                <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-slate-200 text-xs text-slate-400">
                  No orders awaiting courier
                </div>
              ) : (
                [...readyOrders, ...enRouteOrders].map((order) => (
                  <div key={order._id} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 font-mono">#{order.orderNumber}</span>
                      <StatusBadge status={order.status} />
                    </div>

                    <div className="text-xs text-slate-700 space-y-1">
                      {order.items?.map((item, i) => (
                        <div key={i} className="font-medium">
                          {item.quantity}x {item.name}
                        </div>
                      ))}
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-xl text-[11px] text-slate-600 border border-slate-100">
                      {order.deliveryPartner ? (
                        <p className="font-bold text-slate-800">
                          Courier: {order.deliveryPartner.name} ({order.deliveryPartner.phone || 'Phone on file'})
                        </p>
                      ) : (
                        <p className="text-amber-700 font-semibold animate-pulse">
                          Awaiting courier assignment...
                        </p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Menu Manager & 86 Item Availability Toggle */}
        {activeTab === 'menu' && (
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Live Item Availability (86 Control)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Toggle items out-of-stock in real time if ingredients run out. Customers will be immediately prevented from ordering them.
              </p>
            </div>

            <div className="space-y-6">
              {menuData.map((category) => (
                <div key={category._id} className="border-t border-slate-100 pt-4">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">{category.name}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {category.items?.map((dish) => (
                      <div
                        key={dish._id}
                        className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                          dish.isAvailable ? 'border-slate-200 bg-white' : 'border-rose-200 bg-rose-50/50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={dish.imageUrl}
                            alt={dish.name}
                            className="w-12 h-12 rounded-xl object-cover"
                          />
                          <div>
                            <p className="text-xs font-bold text-slate-900 line-clamp-1">{dish.name}</p>
                            <p className="text-xs font-semibold text-slate-500">
                              ${(dish.basePriceCents / 100).toFixed(2)}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => handleToggleItemAvailability(dish._id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs ${
                            dish.isAvailable
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-rose-600 text-white hover:bg-rose-700'
                          }`}
                        >
                          {dish.isAvailable ? 'In Stock' : 'Sold Out (86)'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Sales & Analytics */}
        {activeTab === 'analytics' && analytics && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Gross Sales</span>
                <p className="text-3xl font-black text-slate-900 mt-2">
                  ${(analytics.totalRevenueCents / 100).toFixed(2)}
                </p>
                <p className="text-xs text-slate-500 mt-1">Total revenue generated</p>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Orders Received</span>
                <p className="text-3xl font-black text-slate-900 mt-2">{analytics.totalOrders}</p>
                <p className="text-xs text-slate-500 mt-1">{analytics.completedOrders} delivered</p>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Average Ticket</span>
                <p className="text-3xl font-black text-slate-900 mt-2">
                  ${(analytics.averageOrderValueCents / 100).toFixed(2)}
                </p>
                <p className="text-xs text-slate-500 mt-1">Per order average</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Accept & Prep Time Modal */}
      {prepModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <h3 className="text-base font-extrabold text-slate-900">Set Kitchen Prep Time</h3>
            <p className="text-xs text-slate-600">
              How many minutes until #{prepModalOrder.orderNumber} is ready for pickup?
            </p>

            <div className="grid grid-cols-3 gap-2">
              {[15, 25, 40].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setPrepMinutes(mins)}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                    prepMinutes === mins
                      ? 'border-brand-600 bg-brand-50 text-brand-700 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {mins} mins
                </button>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setPrepModalOrder(null)}
                className="flex-1 py-2 px-3 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={handleAcceptOrder}
                className="flex-1 py-2 px-3 rounded-xl bg-brand-600 text-white text-xs font-bold shadow-md shadow-brand-500/20"
              >
                Confirm & Accept
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Order Modal */}
      {rejectModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <h3 className="text-base font-extrabold text-rose-600">Reject Order #{rejectModalOrder.orderNumber}?</h3>
            <p className="text-xs text-slate-600">
              Rejecting will automatically cancel the order and issue a 100% full refund to the customer.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Reason for kitchen rejection</label>
              <input
                type="text"
                placeholder="e.g. Kitchen overwhelmed / sold out"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-rose-500 outline-none"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setRejectModalOrder(null)}
                className="flex-1 py-2 px-3 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold"
              >
                Back
              </button>
              <button
                onClick={handleRejectOrder}
                className="flex-1 py-2 px-3 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                Reject & Refund
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
