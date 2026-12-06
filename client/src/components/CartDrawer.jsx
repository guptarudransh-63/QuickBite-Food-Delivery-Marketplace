import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { X, Trash2, Plus, Minus, ArrowRight, Tag, ShoppingBag, AlertTriangle } from 'lucide-react';

export const CartDrawer = () => {
  const {
    cart,
    pricing,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeItem,
    clearCart,
    applyPromo,
    conflictModal,
    setConflictModal,
    confirmClearAndAdd
  } = useCart();

  const [promoInput, setPromoInput] = useState('');
  const [promoMessage, setPromoMessage] = useState('');
  const [promoError, setPromoError] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const navigate = useNavigate();

  if (!isCartOpen && !conflictModal) return null;

  const handleApplyPromo = async (e) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    try {
      setPromoLoading(true);
      setPromoError('');
      setPromoMessage('');
      const data = await applyPromo(promoInput.trim());
      if (data.success) {
        setPromoMessage(`Code "${data.pricing?.promoCodeApplied}" applied!`);
        setPromoInput('');
      }
    } catch (err) {
      setPromoError(err.message || 'Invalid promo code');
    } finally {
      setPromoLoading(false);
    }
  };

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    navigate('/checkout');
  };

  return (
    <>
      {/* Background overlay */}
      <div
        onClick={() => setIsCartOpen(false)}
        className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs transition-opacity animate-in fade-in"
      />

      {/* Slide-over Drawer */}
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-250">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-brand-600" />
            <h2 className="text-base font-bold text-slate-900">Your QuickBite Cart</h2>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Items List */}
        {!cart?.items || cart.items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 text-brand-600 flex items-center justify-center mb-4">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-800">Your cart is empty</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              Explore delicious meals and fresh bites from nearby restaurants and add them to your cart.
            </p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Restaurant header */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Order from {cart.restaurant?.name || 'Restaurant'}
              </span>
              <button
                onClick={clearCart}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline"
              >
                Clear Cart
              </button>
            </div>

            {/* Items */}
            <div className="space-y-3">
              {cart.items.map((item) => (
                <div
                  key={item._id}
                  className="p-3 rounded-xl border border-slate-200/80 hover:border-slate-300 transition-colors bg-white shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">{item.name}</span>
                        <span className="text-xs font-bold text-slate-900">
                          ${(item.itemTotalCents / 100).toFixed(2)}
                        </span>
                      </div>

                      {/* Selected options tags */}
                      {item.selectedOptions?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {item.selectedOptions.map((opt, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded"
                            >
                              {opt.optionName} {opt.priceDeltaCents > 0 && `(+$${(opt.priceDeltaCents / 100).toFixed(2)})`}
                            </span>
                          ))}
                        </div>
                      )}

                      {item.specialInstructions && (
                        <p className="text-[10px] text-amber-700 italic mt-1">
                          "{item.specialInstructions}"
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Quantity Actions */}
                  <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => removeItem(item._id)}
                      className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                      title="Remove item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex items-center border border-slate-200 rounded-lg bg-slate-50">
                      <button
                        onClick={() => updateQuantity(item._id, item.quantity - 1)}
                        className="p-1 text-slate-600 hover:text-slate-900"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold text-slate-900">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item._id, item.quantity + 1)}
                        className="p-1 text-slate-600 hover:text-slate-900"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Promo Code Input */}
            <div className="pt-2">
              <form onSubmit={handleApplyPromo} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Enter Promo (e.g. WELCOME15)"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:border-brand-500 outline-none uppercase font-mono font-medium"
                  />
                </div>
                <button
                  type="submit"
                  disabled={promoLoading || !promoInput.trim()}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold"
                >
                  {promoLoading ? '...' : 'Apply'}
                </button>
              </form>

              {promoMessage && (
                <p className="text-[11px] font-bold text-emerald-600 mt-1">✓ {promoMessage}</p>
              )}
              {promoError && (
                <p className="text-[11px] font-bold text-rose-600 mt-1">⚠️ {promoError}</p>
              )}
            </div>

            {/* Authoritative Financial Breakdown */}
            {pricing && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-800">
                    ${(pricing.subtotalCents / 100).toFixed(2)}
                  </span>
                </div>

                {pricing.discountCents > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Discount ({pricing.promoCodeApplied})</span>
                    <span>-${(pricing.discountCents / 100).toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span>Delivery Fee</span>
                  <span className="font-semibold text-slate-800">
                    ${(pricing.deliveryFeeCents / 100).toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span>Service Fee (5%)</span>
                  <span className="font-semibold text-slate-800">
                    ${(pricing.serviceFeeCents / 100).toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span>Estimated Tax</span>
                  <span className="font-semibold text-slate-800">
                    ${(pricing.taxCents / 100).toFixed(2)}
                  </span>
                </div>

                {pricing.tipCents > 0 && (
                  <div className="flex justify-between">
                    <span>Courier Tip</span>
                    <span className="font-semibold text-slate-800">
                      ${(pricing.tipCents / 100).toFixed(2)}
                    </span>
                  </div>
                )}

                <div className="border-t border-slate-200 pt-2 mt-2 flex justify-between text-sm font-extrabold text-slate-900">
                  <span>Estimated Total</span>
                  <span className="text-brand-600">
                    ${(pricing.totalCents / 100).toFixed(2)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Checkout CTA */}
        {cart?.items?.length > 0 && (
          <div className="p-4 border-t border-slate-100 bg-white">
            <button
              onClick={handleProceedToCheckout}
              className="w-full py-3 px-6 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md shadow-brand-500/20 flex items-center justify-between transition-transform active:scale-[0.98]"
            >
              <span>Review Order & Pay</span>
              <div className="flex items-center gap-1.5 font-extrabold">
                <span>${((pricing?.totalCents || 0) / 100).toFixed(2)}</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Multi-Restaurant Conflict Modal */}
      {conflictModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 border border-slate-200 animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-slate-900">Start new cart?</h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              {conflictModal.message || 'Your cart contains items from another restaurant. Would you like to clear your existing cart to add this item?'}
            </p>
            <div className="flex gap-2 mt-6">
              <button
                onClick={() => setConflictModal(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50"
              >
                Keep Current Cart
              </button>
              <button
                onClick={confirmClearAndAdd}
                className="flex-1 py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-md shadow-brand-500/20"
              >
                Clear & Add Item
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
