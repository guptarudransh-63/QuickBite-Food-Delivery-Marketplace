import React, { useState, useEffect } from 'react';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { MapView } from '../../components/MapView.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import {
  Bike,
  MapPin,
  Clock,
  DollarSign,
  CheckCircle2,
  Navigation,
  ArrowRight,
  Shield,
  Phone,
  Power
} from 'lucide-react';

export const DeliveryDashboard = () => {
  const { user, refreshUser } = useAuth();
  const { socket } = useSocket();
  const [isOnline, setIsOnline] = useState(user?.deliveryPartnerProfile?.isOnline ?? true);
  const [offers, setOffers] = useState([]);
  const [activeOrder, setActiveOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchDeliveryData();

    if (socket) {
      socket.on('new_delivery_offer_available', () => {
        fetchDeliveryData();
      });

      socket.on('driver_order_updated', () => {
        fetchDeliveryData();
      });
    }

    return () => {
      if (socket) {
        socket.off('new_delivery_offer_available');
        socket.off('driver_order_updated');
      }
    };
  }, [socket]);

  const fetchDeliveryData = async () => {
    try {
      setLoading(true);
      // Fetch available offers
      const offersData = await api.get('/orders/delivery/offers');
      if (offersData.success) {
        setOffers(offersData.offers);
      }

      // Check if driver has an active order
      const myOrdersData = await api.get('/orders/my');
      // Driver orders or current assigned order
      if (user?.deliveryPartnerProfile?.currentOrderId) {
        const activeData = await api.get(`/orders/${user.deliveryPartnerProfile.currentOrderId}`);
        if (activeData.success && activeData.order && !['delivered', 'cancelled', 'refunded'].includes(activeData.order.status)) {
          setActiveOrder(activeData.order);
        } else {
          setActiveOrder(null);
        }
      } else {
        // Find if any order is assigned to driver
        const currentActive = offersData.offers?.find(o => o.deliveryPartner?._id === user?.id);
        setActiveOrder(currentActive || null);
      }
    } catch (err) {
      console.error('Error fetching delivery data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleOnline = async () => {
    const nextState = !isOnline;
    setIsOnline(nextState);
    try {
      await api.put('/auth/profile', { isOnline: nextState });
      await refreshUser();
    } catch (err) {
      console.error('Error toggling online status:', err);
    }
  };

  const handleAcceptJob = async (orderId) => {
    try {
      setActionLoading(true);
      const data = await api.put(`/orders/delivery/${orderId}/accept`);
      if (data.success) {
        setActiveOrder(data.order);
        fetchDeliveryData();
      }
    } catch (err) {
      alert(err.message || 'Job was already claimed by another driver.');
      fetchDeliveryData();
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmPickup = async () => {
    if (!activeOrder) return;
    try {
      setActionLoading(true);
      const data = await api.put(`/orders/delivery/${activeOrder._id}/pickup`);
      if (data.success) {
        setActiveOrder(data.order);
      }
    } catch (err) {
      alert(err.message || 'Failed to confirm pickup');
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkEnRoute = async () => {
    if (!activeOrder) return;
    try {
      setActionLoading(true);
      const data = await api.put(`/orders/delivery/${activeOrder._id}/en-route`);
      if (data.success) {
        setActiveOrder(data.order);
      }
    } catch (err) {
      alert(err.message || 'Failed to mark en route');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteDelivery = async () => {
    if (!activeOrder) return;
    try {
      setActionLoading(true);
      const data = await api.put(`/orders/delivery/${activeOrder._id}/deliver`);
      if (data.success) {
        setActiveOrder(null);
        await refreshUser();
        fetchDeliveryData();
      }
    } catch (err) {
      alert(err.message || 'Failed to complete delivery');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Header Card with Online Switch */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center font-bold text-xl border border-brand-200">
              <Bike className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-slate-900">{user?.name || 'Delivery Partner'}</h1>
                <span className="text-[11px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded uppercase">
                  {user?.deliveryPartnerProfile?.vehicleType || 'Car'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Rating: {user?.deliveryPartnerProfile?.rating || '4.9'} ★ • Total Deliveries: {user?.deliveryPartnerProfile?.totalDeliveries || 0}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleToggleOnline}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 transition-all shadow-sm ${
                isOnline
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-4 ring-emerald-100'
                  : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
              }`}
            >
              <Power className="w-4 h-4" />
              <span>{isOnline ? 'YOU ARE ONLINE' : 'GO ONLINE'}</span>
            </button>
          </div>
        </div>

        {/* Active Order Workflow Section */}
        {activeOrder ? (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-brand-500 shadow-md space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand-600">
                  Active Delivery Assignment
                </span>
                <h2 className="text-xl font-black text-slate-900 mt-0.5">
                  Order #{activeOrder.orderNumber}
                </h2>
              </div>
              <StatusBadge status={activeOrder.status} />
            </div>

            {/* Map Preview */}
            <MapView
              restaurantCoords={activeOrder.restaurant?.location?.coordinates || [-73.9934, 40.7492]}
              dropoffCoords={activeOrder.deliveryAddress?.coordinates || [-73.9857, 40.7484]}
              restaurantName={activeOrder.restaurant?.name}
              dropoffAddress={activeOrder.deliveryAddress?.street}
              className="h-64 sm:h-72"
            />

            {/* Pickup & Dropoff Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-orange-50/60 rounded-2xl border border-orange-200 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-orange-900">
                  <MapPin className="w-4 h-4 text-brand-600" />
                  <span>PICKUP FROM</span>
                </div>
                <p className="text-sm font-extrabold text-slate-900">{activeOrder.restaurant?.name}</p>
                <p className="text-xs text-slate-600">{activeOrder.restaurant?.address?.street}, {activeOrder.restaurant?.address?.city}</p>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <Navigation className="w-4 h-4 text-slate-600" />
                  <span>DROPOFF TO</span>
                </div>
                <p className="text-sm font-extrabold text-slate-900">
                  {activeOrder.deliveryAddress?.street} {activeOrder.deliveryAddress?.apartment && `, ${activeOrder.deliveryAddress.apartment}`}
                </p>
                <p className="text-xs text-slate-600">
                  {activeOrder.deliveryAddress?.city}, {activeOrder.deliveryAddress?.state} {activeOrder.deliveryAddress?.zipCode}
                </p>
                {activeOrder.deliveryAddress?.deliveryInstructions && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 p-1.5 rounded mt-1 font-medium">
                    Note: {activeOrder.deliveryAddress.deliveryInstructions}
                  </p>
                )}
              </div>
            </div>

            {/* Step-by-Step Navigation Action Buttons */}
            <div className="pt-2">
              {activeOrder.status === 'delivery_assigned' && (
                <button
                  onClick={handleConfirmPickup}
                  disabled={actionLoading}
                  className="w-full py-4 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-sm shadow-md shadow-brand-500/20 flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Confirm Pickup at Restaurant</span>
                </button>
              )}

              {activeOrder.status === 'picked_up' && (
                <button
                  onClick={handleMarkEnRoute}
                  disabled={actionLoading}
                  className="w-full py-4 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-sm shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
                >
                  <Navigation className="w-5 h-5" />
                  <span>Start Navigation (En Route to Customer)</span>
                </button>
              )}

              {activeOrder.status === 'on_the_way' && (
                <button
                  onClick={handleCompleteDelivery}
                  disabled={actionLoading}
                  className="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Confirm Delivery Completed</span>
                </button>
              )}
            </div>
          </div>
        ) : null}

        {/* Available Job Offers Board */}
        {!activeOrder && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                Available Delivery Offers ({offers.length})
              </h2>
              <span className="text-xs text-slate-500">Live Offers Near Manhattan</span>
            </div>

            {!isOnline ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
                <p className="text-sm font-bold text-slate-700">You are currently offline</p>
                <p className="text-xs text-slate-400">Toggle "Go Online" above to receive delivery offers</p>
              </div>
            ) : offers.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-slate-200 text-xs text-slate-400">
                No orders waiting for courier right now. New offers will appear automatically via real-time updates!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {offers.map((offer) => {
                  const payoutCents = (offer.pricingSnapshot?.deliveryFeeCents || 0) + (offer.pricingSnapshot?.tipCents || 0);

                  return (
                    <div
                      key={offer._id}
                      className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs hover:border-brand-500 hover:shadow-md transition-all space-y-4"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                        <div>
                          <span className="text-xs font-bold text-slate-900">{offer.restaurant?.name}</span>
                          <p className="text-[11px] text-slate-500">{offer.restaurant?.address?.street}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-base font-black text-emerald-600">
                            ${(payoutCents / 100).toFixed(2)}
                          </span>
                          <p className="text-[10px] text-slate-400 font-medium">Estimated Payout</p>
                        </div>
                      </div>

                      <div className="space-y-2 text-xs text-slate-600">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-brand-600 mt-0.5 shrink-0" />
                          <span>Dropoff: {offer.deliveryAddress?.street}, {offer.deliveryAddress?.city}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>Status: {offer.status.replace(/_/g, ' ')}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleAcceptJob(offer._id)}
                        disabled={actionLoading}
                        className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-50"
                      >
                        <span>Accept Delivery Assignment</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
