import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../api/client.js';
import {
  MapPin,
  CreditCard,
  Banknote,
  ShieldCheck,
  ArrowRight,
  Clock,
  Sparkles,
  AlertCircle
} from 'lucide-react';

const TIP_OPTIONS = [
  { label: '$2.00', value: 200 },
  { label: '$3.00', value: 300 },
  { label: '$4.00', value: 400 },
  { label: '$5.00', value: 500 }
];

export const Checkout = () => {
  const { cart, pricing, updateTip } = useCart();
  const { user, selectedAddress } = useAuth();
  const [selectedTip, setSelectedTip] = useState(pricing?.tipCents || 200);
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  if (!cart?.items || cart.items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-slate-800">Your cart is empty</h2>
        <button
          onClick={() => navigate('/')}
          className="mt-4 px-6 py-2.5 bg-brand-600 text-white rounded-xl text-xs font-bold shadow-md"
        >
          Browse Restaurants
        </button>
      </div>
    );
  }

  const handleTipChange = async (val) => {
    setSelectedTip(val);
    await updateTip(val);
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddress?._id) {
      setError('Please select or add a delivery address');
      return;
    }

    try {
      setLoading(true);
      setError('');

      // Generate client-side idempotency key for deduplication
      const idempotencyKey = `idemp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

      const data = await api.post('/orders/checkout', {
        addressId: selectedAddress._id,
        paymentMethod,
        tipCents: selectedTip,
        idempotencyKey
      });

      if (data.success && data.order) {
        // Direct to live order tracking page
        navigate(`/orders/${data.order._id}/track`);
      }
    } catch (err) {
      setError(err.message || 'Checkout failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mb-6">Review & Place Order</h1>

        {error && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-2xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Delivery & Payment Details */}
          <div className="lg:col-span-7 space-y-6">
            {/* Delivery Address Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-brand-600" />
                  <h2 className="text-sm font-bold text-slate-900">Delivery Address</h2>
                </div>
              </div>

              {selectedAddress ? (
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                  <p className="text-xs font-bold text-slate-900">
                    {selectedAddress.street} {selectedAddress.apartment && `, ${selectedAddress.apartment}`}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedAddress.city}, {selectedAddress.state} {selectedAddress.zipCode}
                  </p>
                  {selectedAddress.deliveryInstructions && (
                    <p className="text-[11px] text-amber-800 bg-amber-50 p-2 rounded mt-2 border border-amber-100">
                      Note: {selectedAddress.deliveryInstructions}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-rose-600">No delivery address selected</p>
              )}
            </div>

            {/* Courier Tip Selection */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Courier Tip</h2>
                <span className="text-xs text-slate-500 font-medium">100% goes to your delivery partner</span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {TIP_OPTIONS.map((tip) => (
                  <button
                    key={tip.value}
                    type="button"
                    onClick={() => handleTipChange(tip.value)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                      selectedTip === tip.value
                        ? 'border-brand-600 bg-brand-50 text-brand-700 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    {tip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Payment Method</h2>

              <div className="space-y-2">
                <label
                  onClick={() => setPaymentMethod('card')}
                  className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                    paymentMethod === 'card'
                      ? 'border-brand-500 bg-brand-50/40 ring-1 ring-brand-500'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <CreditCard className="w-5 h-5 text-slate-700" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">Credit / Debit Card</p>
                      <p className="text-[11px] text-slate-500">Stripe test simulation / instant authorization</p>
                    </div>
                  </div>
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${paymentMethod === 'card' ? 'border-brand-600 bg-brand-600' : 'border-slate-300'}`}>
                    {paymentMethod === 'card' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                </label>

                <label
                  onClick={() => setPaymentMethod('cash_on_delivery')}
                  className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                    paymentMethod === 'cash_on_delivery'
                      ? 'border-brand-500 bg-brand-50/40 ring-1 ring-brand-500'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Banknote className="w-5 h-5 text-slate-700" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">Cash on Delivery</p>
                      <p className="text-[11px] text-slate-500">Pay the courier directly in cash upon arrival</p>
                    </div>
                  </div>
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${paymentMethod === 'cash_on_delivery' ? 'border-brand-600 bg-brand-600' : 'border-slate-300'}`}>
                    {paymentMethod === 'cash_on_delivery' && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary & Place Order */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
                Order Summary ({cart.restaurant?.name})
              </h2>

              {/* Items List */}
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {cart.items.map((item) => (
                  <div key={item._id} className="flex items-start justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-900">{item.quantity}x {item.name}</span>
                      {item.selectedOptions?.length > 0 && (
                        <p className="text-[10px] text-slate-500">
                          {item.selectedOptions.map(o => o.optionName).join(', ')}
                        </p>
                      )}
                    </div>
                    <span className="font-bold text-slate-900">
                      ${(item.itemTotalCents / 100).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Financial Calculation Breakdown */}
              {pricing && (
                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-semibold text-slate-900">${(pricing.subtotalCents / 100).toFixed(2)}</span>
                  </div>

                  {pricing.discountCents > 0 && (
                    <div className="flex justify-between text-emerald-600 font-bold">
                      <span>Discount ({pricing.promoCodeApplied})</span>
                      <span>-${(pricing.discountCents / 100).toFixed(2)}</span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span>Delivery Fee</span>
                    <span className="font-semibold text-slate-900">${(pricing.deliveryFeeCents / 100).toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between">
                    <span>Service Fee</span>
                    <span className="font-semibold text-slate-900">${(pricing.serviceFeeCents / 100).toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between">
                    <span>Taxes</span>
                    <span className="font-semibold text-slate-900">${(pricing.taxCents / 100).toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between">
                    <span>Courier Tip</span>
                    <span className="font-semibold text-slate-900">${(selectedTip / 100).toFixed(2)}</span>
                  </div>

                  <div className="border-t border-slate-200 pt-2 flex justify-between text-base font-extrabold text-slate-900">
                    <span>Total</span>
                    <span className="text-brand-600">
                      ${((pricing.totalCents) / 100).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              {/* Place Order Button */}
              <button
                onClick={handlePlaceOrder}
                disabled={loading}
                className="w-full mt-4 py-3.5 px-6 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-sm shadow-md shadow-brand-500/25 flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? (
                  <span>Processing Order...</span>
                ) : (
                  <>
                    <span>Place Order</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 text-center pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Zero-risk test mode • Authoritative server pricing</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
