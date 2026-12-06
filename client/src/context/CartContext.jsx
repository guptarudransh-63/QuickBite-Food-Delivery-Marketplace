import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [conflictModal, setConflictModal] = useState(null); // { pendingItem, currentRestaurantName }

  useEffect(() => {
    if (user) {
      loadCart();
    } else {
      setCart(null);
      setPricing(null);
    }
  }, [user]);

  const loadCart = async () => {
    try {
      setLoading(true);
      const data = await api.get('/cart');
      if (data.success) {
        setCart(data.cart);
        setPricing(data.pricing);
      }
    } catch (err) {
      console.warn('Error loading cart:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const addItem = async ({ menuItemId, quantity = 1, selectedOptions = [], specialInstructions = '', clearIfDifferentRestaurant = false }) => {
    try {
      const data = await api.post('/cart/items', {
        menuItemId,
        quantity,
        selectedOptions,
        specialInstructions,
        clearIfDifferentRestaurant
      });

      if (data.success) {
        setCart(data.cart);
        setPricing(data.pricing);
        setIsCartOpen(true);
        setConflictModal(null);
        return { success: true };
      }
    } catch (err) {
      if (err.status === 409 && err.data?.conflictType === 'DIFFERENT_RESTAURANT') {
        setConflictModal({
          pendingItem: { menuItemId, quantity, selectedOptions, specialInstructions },
          message: err.data.message
        });
        return { conflict: true };
      }
      throw err;
    }
  };

  const confirmClearAndAdd = async () => {
    if (!conflictModal?.pendingItem) return;
    await addItem({
      ...conflictModal.pendingItem,
      clearIfDifferentRestaurant: true
    });
  };

  const updateQuantity = async (itemId, quantity) => {
    try {
      const data = await api.put(`/cart/items/${itemId}`, { quantity });
      if (data.success) {
        setCart(data.cart);
        setPricing(data.pricing);
      }
    } catch (err) {
      console.error('Error updating quantity:', err);
    }
  };

  const removeItem = async (itemId) => {
    try {
      const data = await api.delete(`/cart/items/${itemId}`);
      if (data.success) {
        setCart(data.cart);
        setPricing(data.pricing);
      }
    } catch (err) {
      console.error('Error removing item:', err);
    }
  };

  const clearCart = async () => {
    try {
      const data = await api.delete('/cart');
      if (data.success) {
        setCart(data.cart);
        setPricing(null);
      }
    } catch (err) {
      console.error('Error clearing cart:', err);
    }
  };

  const applyPromo = async (code) => {
    const data = await api.post('/cart/promo', { code });
    if (data.success) {
      setCart(data.cart);
      setPricing(data.pricing);
    }
    return data;
  };

  const updateTip = async (tipCents) => {
    const data = await api.post('/cart/tip', { tipCents });
    if (data.success) {
      setCart(data.cart);
      setPricing(data.pricing);
    }
    return data;
  };

  const totalItemCount = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        pricing,
        loading,
        isCartOpen,
        setIsCartOpen,
        conflictModal,
        setConflictModal,
        confirmClearAndAdd,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        applyPromo,
        updateTip,
        totalItemCount,
        refreshCart: loadCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
