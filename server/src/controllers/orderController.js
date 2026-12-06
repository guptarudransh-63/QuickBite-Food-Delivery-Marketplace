import { Order } from '../models/Order.js';
import { Cart } from '../models/Cart.js';
import { Address } from '../models/Address.js';
import { Restaurant } from '../models/Restaurant.js';
import { calculateCartPricing } from '../services/pricingService.js';
import { transitionOrderState } from '../services/orderStateMachine.js';
import { processPayment } from '../services/paymentService.js';
import { calculateEligibleRefund, executeRefund } from '../services/refundService.js';
import { assignOrderToPartner, autoAssignDeliveryPartner } from '../services/deliveryAssignmentService.js';
import { emitToRestaurant, broadcastNewDeliveryOffer } from '../sockets/socketManager.js';

/**
 * Checkout and create order
 */
export const checkout = async (req, res, next) => {
  try {
    const { addressId, paymentMethod = 'card', tipCents = 200, idempotencyKey } = req.body;

    // Check idempotency
    if (idempotencyKey) {
      const existing = await Order.findOne({ 'payment.idempotencyKey': idempotencyKey })
        .populate('restaurant', 'name slug logoUrl bannerUrl')
        .populate('customer', 'name email phone');
      if (existing) {
        return res.json({ success: true, order: existing, isIdempotentReplay: true });
      }
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart || !cart.items || cart.items.length === 0 || !cart.restaurant) {
      return res.status(400).json({ success: false, message: 'Your cart is empty' });
    }

    // Validate delivery address
    const address = await Address.findOne({ _id: addressId, user: req.user._id });
    if (!address) {
      return res.status(400).json({ success: false, message: 'Please select a valid delivery address' });
    }

    // Validate restaurant
    const restaurant = await Restaurant.findById(cart.restaurant);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    if (!restaurant.isAcceptingOrders) {
      return res.status(400).json({
        success: false,
        message: `${restaurant.name} is currently not accepting orders.`
      });
    }

    // Calculate authoritative pricing
    const pricing = await calculateCartPricing({
      items: cart.items,
      restaurantId: restaurant._id,
      promoCode: cart.appliedPromoCode,
      tipCents,
      userId: req.user._id
    });

    // Check minimum order
    if (pricing.subtotalCents < restaurant.minOrderCents) {
      return res.status(400).json({
        success: false,
        message: `Minimum order for ${restaurant.name} is $${(restaurant.minOrderCents / 100).toFixed(2)}`
      });
    }

    // Generate readable order number: QB-YYYYMMDD-XXXX
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randStr = Math.random().toString(36).substring(2, 6).toUpperCase();
    const orderNumber = `QB-${dateStr}-${randStr}`;

    // Create Order
    const order = new Order({
      orderNumber,
      customer: req.user._id,
      restaurant: restaurant._id,
      items: pricing.items,
      deliveryAddress: {
        street: address.street,
        apartment: address.apartment || '',
        city: address.city,
        state: address.state,
        zipCode: address.zipCode,
        coordinates: address.location.coordinates,
        deliveryInstructions: address.deliveryInstructions || ''
      },
      pricingSnapshot: {
        subtotalCents: pricing.subtotalCents,
        discountCents: pricing.discountCents,
        deliveryFeeCents: pricing.deliveryFeeCents,
        serviceFeeCents: pricing.serviceFeeCents,
        taxCents: pricing.taxCents,
        tipCents: pricing.tipCents,
        totalCents: pricing.totalCents,
        promoCodeApplied: pricing.promoCodeApplied
      },
      status: 'placed',
      prepTimeMinutes: restaurant.prepTimeEstimateMinutes || 25,
      estimatedDeliveryAt: new Date(Date.now() + ((restaurant.prepTimeEstimateMinutes || 25) + 20) * 60000),
      stateHistory: [{
        fromState: 'pending_payment',
        toState: 'placed',
        actorId: req.user._id,
        actorRole: 'customer',
        reason: 'Order placed by customer',
        timestamp: new Date()
      }]
    });

    await order.save();

    // Process payment
    const paymentResult = await processPayment({
      orderId: order._id,
      amountCents: pricing.totalCents,
      paymentMethod,
      idempotencyKey
    });

    // Clear cart upon successful order creation
    await Cart.findOneAndUpdate(
      { user: req.user._id },
      { $set: { items: [], restaurant: null, appliedPromoCode: null } }
    );

    // Populate for response & socket
    const populatedOrder = await Order.findById(order._id)
      .populate('restaurant', 'name slug logoUrl bannerUrl address phone')
      .populate('customer', 'name email phone');

    // Alert restaurant in real time
    emitToRestaurant(restaurant._id.toString(), 'new_order_placed', { order: populatedOrder });

    res.status(201).json({
      success: true,
      order: populatedOrder,
      payment: paymentResult
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Customer gets their orders
 */
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ customer: req.user._id })
      .sort({ createdAt: -1 })
      .populate('restaurant', 'name slug logoUrl bannerUrl ratingAverage')
      .populate('deliveryPartner', 'name phone');

    res.json({ success: true, count: orders.length, orders });
  } catch (err) {
    next(err);
  }
};

/**
 * Get single order with authorization check (IDOR protection)
 */
export const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('restaurant')
      .populate('customer', 'name email phone')
      .populate('deliveryPartner', 'name phone deliveryPartnerProfile');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // IDOR protection: only customer, restaurant owner/staff, assigned delivery partner, or admin can access
    const isCustomer = String(order.customer._id) === String(req.user._id);
    const isRestaurantOwner = String(order.restaurant?.owner) === String(req.user._id);
    const isRestaurantStaff = order.restaurant?.staff?.some(s => String(s) === String(req.user._id));
    const isDriver = order.deliveryPartner && String(order.deliveryPartner._id) === String(req.user._id);
    const isAdmin = req.user.roles.includes('admin');

    if (!isCustomer && !isRestaurantOwner && !isRestaurantStaff && !isDriver && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this order' });
    }

    res.json({ success: true, order });
  } catch (err) {
    next(err);
  }
};

/**
 * Cancel order
 */
export const cancelOrder = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const isCustomer = String(order.customer) === String(req.user._id);
    const isAdmin = req.user.roles.includes('admin');

    if (!isCustomer && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this order' });
    }

    const refundCalc = calculateEligibleRefund(order);

    const updatedOrder = await transitionOrderState({
      orderId: order._id,
      toState: 'cancelled',
      actorId: req.user._id,
      actorRole: isAdmin ? 'admin' : 'customer',
      reason: reason || 'Customer requested cancellation'
    });

    if (refundCalc.eligible && refundCalc.amountCents > 0) {
      await executeRefund({
        orderId: order._id,
        amountCents: refundCalc.amountCents,
        reason: refundCalc.reason,
        actorId: req.user._id,
        actorRole: isAdmin ? 'admin' : 'system'
      });
    }

    res.json({
      success: true,
      message: 'Order cancelled successfully',
      order: updatedOrder,
      refund: refundCalc
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Restaurant orders dashboard
 */
export const getRestaurantOrders = async (req, res, next) => {
  try {
    const { restaurantId } = req.params;
    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    // Role check
    const isOwner = String(restaurant.owner) === String(req.user._id);
    const isStaff = restaurant.staff?.some(s => String(s) === String(req.user._id));
    const isAdmin = req.user.roles.includes('admin');

    if (!isOwner && !isStaff && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const orders = await Order.find({ restaurant: restaurantId })
      .sort({ createdAt: -1 })
      .populate('customer', 'name phone')
      .populate('deliveryPartner', 'name phone');

    res.json({ success: true, count: orders.length, orders });
  } catch (err) {
    next(err);
  }
};

/**
 * Restaurant accepts order
 */
export const acceptOrder = async (req, res, next) => {
  try {
    const { prepTimeMinutes = 25 } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    order.prepTimeMinutes = prepTimeMinutes;
    await order.save();

    const updatedOrder = await transitionOrderState({
      orderId: order._id,
      toState: 'accepted',
      actorId: req.user._id,
      actorRole: req.user.roles.includes('admin') ? 'admin' : 'restaurant_owner',
      reason: `Accepted with ${prepTimeMinutes} mins prep estimate`
    });

    res.json({ success: true, order: updatedOrder });
  } catch (err) {
    next(err);
  }
};

/**
 * Restaurant rejects order
 */
export const rejectOrder = async (req, res, next) => {
  try {
    const { reason = 'Restaurant cannot fulfill order at this time' } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const updatedOrder = await transitionOrderState({
      orderId: order._id,
      toState: 'cancelled',
      actorId: req.user._id,
      actorRole: 'restaurant_owner',
      reason: `Rejected by kitchen: ${reason}`
    });

    // Full 100% refund for restaurant rejection
    await executeRefund({
      orderId: order._id,
      amountCents: order.pricingSnapshot.totalCents,
      reason: `Full refund due to restaurant rejection: ${reason}`,
      actorId: req.user._id,
      actorRole: 'system'
    });

    res.json({ success: true, message: 'Order rejected and full refund issued', order: updatedOrder });
  } catch (err) {
    next(err);
  }
};

/**
 * Mark order as preparing
 */
export const markPreparing = async (req, res, next) => {
  try {
    const updatedOrder = await transitionOrderState({
      orderId: req.params.id,
      toState: 'preparing',
      actorId: req.user._id,
      actorRole: req.user.roles.includes('admin') ? 'admin' : 'restaurant_owner',
      reason: 'Kitchen started preparation'
    });
    res.json({ success: true, order: updatedOrder });
  } catch (err) {
    next(err);
  }
};

/**
 * Mark order as ready for pickup
 */
export const markReadyForPickup = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('restaurant');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const updatedOrder = await transitionOrderState({
      orderId: order._id,
      toState: 'ready_for_pickup',
      actorId: req.user._id,
      actorRole: req.user.roles.includes('admin') ? 'admin' : 'restaurant_owner',
      reason: 'Order is packed and ready for pickup'
    });

    // Broadcast job offer to delivery network
    broadcastNewDeliveryOffer(updatedOrder);

    // Try auto-assignment
    autoAssignDeliveryPartner(updatedOrder._id).catch(err => {
      console.warn('Auto-assignment notice:', err.message);
    });

    res.json({ success: true, order: updatedOrder });
  } catch (err) {
    next(err);
  }
};

/**
 * Delivery partner: View available delivery offers
 */
export const getDeliveryOffers = async (req, res, next) => {
  try {
    const offers = await Order.find({
      status: { $in: ['accepted', 'preparing', 'ready_for_pickup'] },
      deliveryPartner: null
    })
      .sort({ createdAt: -1 })
      .populate('restaurant', 'name slug address location logoUrl')
      .populate('customer', 'name phone');

    res.json({ success: true, count: offers.length, offers });
  } catch (err) {
    next(err);
  }
};

/**
 * Delivery partner: Accept assignment
 */
export const acceptDeliveryJob = async (req, res, next) => {
  try {
    const order = await assignOrderToPartner({
      orderId: req.params.id,
      partnerId: req.user._id,
      assignedByRole: 'delivery_partner',
      assignedById: req.user._id
    });
    res.json({ success: true, message: 'Delivery assignment accepted!', order });
  } catch (err) {
    next(err);
  }
};

/**
 * Delivery partner: Confirm pickup at restaurant
 */
export const confirmPickup = async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, deliveryPartner: req.user._id });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found or not assigned to you' });
    }

    const updatedOrder = await transitionOrderState({
      orderId: order._id,
      toState: 'picked_up',
      actorId: req.user._id,
      actorRole: 'delivery_partner',
      reason: 'Driver picked up food from restaurant'
    });

    res.json({ success: true, order: updatedOrder });
  } catch (err) {
    next(err);
  }
};

/**
 * Delivery partner: Mark en route
 */
export const markEnRoute = async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, deliveryPartner: req.user._id });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found or not assigned to you' });
    }

    const updatedOrder = await transitionOrderState({
      orderId: order._id,
      toState: 'on_the_way',
      actorId: req.user._id,
      actorRole: 'delivery_partner',
      reason: 'Driver is on the way to customer address'
    });

    res.json({ success: true, order: updatedOrder });
  } catch (err) {
    next(err);
  }
};

/**
 * Delivery partner: Complete delivery
 */
export const completeDelivery = async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, deliveryPartner: req.user._id });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found or not assigned to you' });
    }

    const updatedOrder = await transitionOrderState({
      orderId: order._id,
      toState: 'delivered',
      actorId: req.user._id,
      actorRole: 'delivery_partner',
      reason: 'Driver completed delivery at customer location'
    });

    // Clear driver active order in user profile & increment completed count
    req.user.deliveryPartnerProfile.currentOrderId = null;
    req.user.deliveryPartnerProfile.totalDeliveries = (req.user.deliveryPartnerProfile.totalDeliveries || 0) + 1;
    await req.user.save();

    res.json({ success: true, message: 'Delivery completed!', order: updatedOrder });
  } catch (err) {
    next(err);
  }
};

/**
 * Reorder items from past order
 */
export const reorder = async (req, res, next) => {
  try {
    const pastOrder = await Order.findById(req.params.id);
    if (!pastOrder) {
      return res.status(404).json({ success: false, message: 'Past order not found' });
    }

    // Load user cart
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    // Set restaurant
    cart.restaurant = pastOrder.restaurant;
    cart.items = [];

    // Transfer items
    for (const item of pastOrder.items) {
      cart.items.push({
        menuItem: item.menuItem,
        name: item.name,
        basePriceCents: item.basePriceCents,
        quantity: item.quantity,
        selectedOptions: item.selectedOptions,
        itemTotalCents: item.itemTotalCents,
        specialInstructions: item.specialInstructions || ''
      });
    }

    await cart.save();

    res.json({ success: true, message: 'Items added to your cart!', cart });
  } catch (err) {
    next(err);
  }
};
