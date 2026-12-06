import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useSocket } from '../../context/SocketContext.jsx';
import { MapView } from '../../components/MapView.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import {
  Clock,
  MapPin,
  Bike,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Phone,
  Receipt,
  XCircle,
  HelpCircle
} from 'lucide-react';

const MILESTONES = [
  { key: 'placed', label: 'Order Placed', desc: 'Sent to restaurant' },
  { key: 'accepted', label: 'Accepted', desc: 'Kitchen confirmed' },
  { key: 'preparing', label: 'Preparing', desc: 'Cooking your food' },
  { key: 'ready_for_pickup', label: 'Ready for Pickup', desc: 'Bagged & ready' },
  { key: 'delivery_assigned', label: 'Courier Assigned', desc: 'Heading to restaurant' },
  { key: 'picked_up', label: 'Picked Up', desc: 'Courier has your food' },
  { key: 'on_the_way', label: 'On The Way', desc: 'Heading to you' },
  { key: 'delivered', label: 'Delivered', desc: 'Enjoy your meal!' }
];

export const OrderTracking = () => {
  const { id } = useParams();
  const { socket, joinOrderRoom, leaveOrderRoom } = useSocket();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetchOrder();

    if (id) {
      joinOrderRoom(id);
    }

    if (socket) {
      socket.on('order_status_updated', (updatedData) => {
        if (updatedData.orderId === id) {
          fetchOrder(); // Refetch authoritative state
        }
      });
    }

    return () => {
      if (id) leaveOrderRoom(id);
      if (socket) socket.off('order_status_updated');
    };
  }, [id, socket]);

  const fetchOrder = async () => {
    try {
      const data = await api.get(`/orders/${id}`);
      if (data.success && data.order) {
        setOrder(data.order);
      }
    } catch (err) {
      console.error('Error fetching order:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    try {
      setCancelling(true);
      const data = await api.post(`/orders/${id}/cancel`, { reason: cancelReason });
      if (data.success) {
        setOrder(data.order);
        setCancelModalOpen(false);
      }
    } catch (err) {
      alert(err.message || 'Could not cancel order');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="h-64 bg-slate-200 rounded-3xl animate-pulse mb-6" />
        <div className="h-32 bg-slate-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-slate-800">Order not found</h2>
        <Link to="/orders" className="text-xs font-bold text-brand-600 mt-2 block hover:underline">
          View all orders
        </Link>
      </div>
    );
  }

  // Calculate current milestone index
  const statusIndexMap = {
    placed: 0,
    accepted: 1,
    preparing: 2,
    ready_for_pickup: 3,
    delivery_assigned: 4,
    picked_up: 5,
    on_the_way: 6,
    delivered: 7
  };
  const currentIndex = statusIndexMap[order.status] ?? -1;
  const isCancelled = order.status === 'cancelled' || order.status === 'refunded';

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation & Header */}
        <div className="flex items-center justify-between">
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Orders</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-mono font-bold">#{order.orderNumber}</span>
            <StatusBadge status={order.status} />
          </div>
        </div>

        {/* Live Delivery Hero Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-brand-600">
                {isCancelled ? 'Order Status' : 'Estimated Arrival'}
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-0.5">
                {isCancelled
                  ? 'Order Cancelled'
                  : order.status === 'delivered'
                  ? 'Delivered!'
                  : 'Approx. 15-25 minutes'}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Ordering from <span className="font-bold text-slate-800">{order.restaurant?.name}</span>
              </p>
            </div>

            {/* Cancel Button (if order is not already delivered or cancelled) */}
            {!['delivered', 'cancelled', 'refunded', 'on_the_way'].includes(order.status) && (
              <button
                onClick={() => setCancelModalOpen(true)}
                className="self-start sm:self-auto px-3.5 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors"
              >
                Cancel Order
              </button>
            )}
          </div>

          {/* Stepper Progress Bar */}
          {!isCancelled && (
            <div className="py-2">
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {MILESTONES.map((m, idx) => {
                  const isDone = currentIndex >= idx;
                  const isCurrent = currentIndex === idx;

                  return (
                    <div key={m.key} className="flex flex-col items-center text-center">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                          isCurrent
                            ? 'bg-brand-600 text-white ring-4 ring-brand-100 scale-110'
                            : isDone
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-400 border border-slate-200'
                        }`}
                      >
                        {isDone && !isCurrent ? '✓' : idx + 1}
                      </div>
                      <span className={`text-[10px] font-bold mt-1.5 leading-tight ${isCurrent ? 'text-brand-600' : 'text-slate-600'}`}>
                        {m.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Refund Notice if Cancelled */}
          {order.refund?.status === 'processed' && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-xs">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold">Refund of ${(order.refund.amountCents / 100).toFixed(2)} processed successfully</p>
                <p className="text-[11px] text-emerald-700 mt-0.5">{order.refund.reason}</p>
              </div>
            </div>
          )}

          {/* Map Preview */}
          <MapView
            restaurantCoords={order.restaurant?.location?.coordinates || [-73.9934, 40.7492]}
            dropoffCoords={order.deliveryAddress?.coordinates || [-73.9857, 40.7484]}
            driverCoords={order.deliveryPartner?.deliveryPartnerProfile?.currentLocation?.coordinates}
            restaurantName={order.restaurant?.name}
            dropoffAddress={order.deliveryAddress?.street}
            className="h-64 sm:h-80"
          />

          {/* Courier Card (if assigned) */}
          {order.deliveryPartner && (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-sm">
                  {order.deliveryPartner.name[0]}
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900">{order.deliveryPartner.name}</p>
                  <p className="text-[11px] text-slate-500 capitalize">
                    {order.deliveryPartner.deliveryPartnerProfile?.vehicleType || 'Courier'} • {order.deliveryPartner.deliveryPartnerProfile?.rating || '4.9'} ★
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg">
                  Assigned Courier
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Order Details & Receipt */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Receipt className="w-4 h-4 text-slate-600" />
            <h2 className="text-sm font-bold text-slate-900">Receipt Details</h2>
          </div>

          <div className="space-y-3">
            {order.items?.map((item, idx) => (
              <div key={idx} className="flex justify-between items-start text-xs">
                <div>
                  <span className="font-bold text-slate-900">{item.quantity}x {item.name}</span>
                  {item.selectedOptions?.length > 0 && (
                    <p className="text-[10px] text-slate-500">
                      {item.selectedOptions.map(o => o.optionName).join(', ')}
                    </p>
                  )}
                </div>
                <span className="font-bold text-slate-900">${(item.itemTotalCents / 100).toFixed(2)}</span>
              </div>
            ))}
          </div>

          {/* Total Breakdown */}
          <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>${(order.pricingSnapshot?.subtotalCents / 100).toFixed(2)}</span>
            </div>
            {order.pricingSnapshot?.discountCents > 0 && (
              <div className="flex justify-between text-emerald-600 font-bold">
                <span>Discount ({order.pricingSnapshot.promoCodeApplied})</span>
                <span>-${(order.pricingSnapshot.discountCents / 100).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span>${(order.pricingSnapshot?.deliveryFeeCents / 100).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Service Fee</span>
              <span>${(order.pricingSnapshot?.serviceFeeCents / 100).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Taxes</span>
              <span>${(order.pricingSnapshot?.taxCents / 100).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tip</span>
              <span>${(order.pricingSnapshot?.tipCents / 100).toFixed(2)}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-black text-slate-900">
              <span>Paid Total</span>
              <span className="text-brand-600">${(order.pricingSnapshot?.totalCents / 100).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Cancel Order Modal */}
      {cancelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900">Cancel this order?</h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              If cancelled before preparation begins, you will receive a full 100% refund. Once kitchen starts cooking, refunds follow the platform cancellation policy.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Reason for cancellation</label>
              <textarea
                placeholder="e.g. Ordered by mistake, wrong delivery address..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-rose-500 outline-none"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50"
              >
                Keep Order
              </button>
              <button
                type="button"
                onClick={handleCancelOrder}
                disabled={cancelling}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
