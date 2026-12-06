import { Cart } from '../models/Cart.js';
import { MenuItem } from '../models/MenuItem.js';
import { calculateCartPricing } from '../services/pricingService.js';

export const getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate('restaurant', 'name slug deliveryFeeCents minOrderCents isAcceptingOrders');

    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    if (cart.items.length === 0 || !cart.restaurant) {
      return res.json({
        success: true,
        cart,
        pricing: {
          subtotalCents: 0,
          discountCents: 0,
          deliveryFeeCents: 0,
          serviceFeeCents: 0,
          taxCents: 0,
          tipCents: cart.tipCents || 200,
          totalCents: 0,
          promoCodeApplied: cart.appliedPromoCode
        }
      });
    }

    // Authoritative pricing check
    try {
      const pricing = await calculateCartPricing({
        items: cart.items,
        restaurantId: cart.restaurant._id,
        promoCode: cart.appliedPromoCode,
        tipCents: cart.tipCents,
        userId: req.user._id
      });

      res.json({
        success: true,
        cart,
        pricing
      });
    } catch (pricingErr) {
      res.json({
        success: true,
        cart,
        pricingError: pricingErr.message,
        pricing: null
      });
    }
  } catch (err) {
    next(err);
  }
};

export const addItemToCart = async (req, res, next) => {
  try {
    const { menuItemId, quantity = 1, selectedOptions = [], specialInstructions = '', clearIfDifferentRestaurant = false } = req.body;

    const dbItem = await MenuItem.findById(menuItemId).populate('restaurant');
    if (!dbItem) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    if (!dbItem.isAvailable) {
      return res.status(400).json({ success: false, message: 'This item is currently out of stock' });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    // Check if adding from different restaurant
    if (cart.restaurant && cart.items.length > 0 && String(cart.restaurant) !== String(dbItem.restaurant._id)) {
      if (!clearIfDifferentRestaurant) {
        return res.status(409).json({
          success: false,
          conflictType: 'DIFFERENT_RESTAURANT',
          message: 'Your cart contains items from another restaurant. Would you like to clear your cart and start a new order?',
          currentRestaurantId: cart.restaurant
        });
      } else {
        // Clear old restaurant items
        cart.items = [];
      }
    }

    cart.restaurant = dbItem.restaurant._id;

    // Calculate item unit price
    let extraDeltaCents = 0;
    for (const opt of selectedOptions) {
      extraDeltaCents += opt.priceDeltaCents || 0;
    }
    const itemTotalCents = (dbItem.basePriceCents + extraDeltaCents) * quantity;

    cart.items.push({
      menuItem: dbItem._id,
      name: dbItem.name,
      basePriceCents: dbItem.basePriceCents,
      quantity,
      selectedOptions,
      itemTotalCents,
      specialInstructions: specialInstructions.slice(0, 200)
    });

    await cart.save();

    // Recalculate
    const pricing = await calculateCartPricing({
      items: cart.items,
      restaurantId: cart.restaurant,
      promoCode: cart.appliedPromoCode,
      tipCents: cart.tipCents,
      userId: req.user._id
    });

    res.json({ success: true, cart, pricing });
  } catch (err) {
    next(err);
  }
};

export const updateCartItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    const item = cart.items.id(req.params.itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Cart item not found' });
    }

    if (quantity <= 0) {
      cart.items.pull({ _id: req.params.itemId });
    } else {
      item.quantity = quantity;
      let optSum = 0;
      for (const opt of item.selectedOptions) {
        optSum += opt.priceDeltaCents || 0;
      }
      item.itemTotalCents = (item.basePriceCents + optSum) * quantity;
    }

    if (cart.items.length === 0) {
      cart.restaurant = null;
      cart.appliedPromoCode = null;
    }

    await cart.save();

    let pricing = null;
    if (cart.restaurant && cart.items.length > 0) {
      pricing = await calculateCartPricing({
        items: cart.items,
        restaurantId: cart.restaurant,
        promoCode: cart.appliedPromoCode,
        tipCents: cart.tipCents,
        userId: req.user._id
      });
    }

    res.json({ success: true, cart, pricing });
  } catch (err) {
    next(err);
  }
};

export const removeCartItem = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    cart.items.pull({ _id: req.params.itemId });

    if (cart.items.length === 0) {
      cart.restaurant = null;
      cart.appliedPromoCode = null;
    }

    await cart.save();

    let pricing = null;
    if (cart.restaurant && cart.items.length > 0) {
      pricing = await calculateCartPricing({
        items: cart.items,
        restaurantId: cart.restaurant,
        promoCode: cart.appliedPromoCode,
        tipCents: cart.tipCents,
        userId: req.user._id
      });
    }

    res.json({ success: true, cart, pricing });
  } catch (err) {
    next(err);
  }
};

export const clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOneAndUpdate(
      { user: req.user._id },
      { $set: { items: [], restaurant: null, appliedPromoCode: null } },
      { new: true }
    );
    res.json({ success: true, cart, message: 'Cart cleared' });
  } catch (err) {
    next(err);
  }
};

export const applyPromo = async (req, res, next) => {
  try {
    const { code } = req.body;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }

    const pricing = await calculateCartPricing({
      items: cart.items,
      restaurantId: cart.restaurant,
      promoCode: code,
      tipCents: cart.tipCents,
      userId: req.user._id
    });

    if (!pricing.promoCodeApplied) {
      return res.status(400).json({ success: false, message: 'Invalid or ineligible promo code' });
    }

    cart.appliedPromoCode = pricing.promoCodeApplied;
    await cart.save();

    res.json({ success: true, message: `Promo code ${pricing.promoCodeApplied} applied!`, cart, pricing });
  } catch (err) {
    next(err);
  }
};

export const updateTip = async (req, res, next) => {
  try {
    const { tipCents } = req.body;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    cart.tipCents = Math.max(0, parseInt(tipCents, 10) || 0);
    await cart.save();

    let pricing = null;
    if (cart.restaurant && cart.items.length > 0) {
      pricing = await calculateCartPricing({
        items: cart.items,
        restaurantId: cart.restaurant,
        promoCode: cart.appliedPromoCode,
        tipCents: cart.tipCents,
        userId: req.user._id
      });
    }

    res.json({ success: true, cart, pricing });
  } catch (err) {
    next(err);
  }
};
