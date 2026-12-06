import { Review } from '../models/Review.js';
import { Order } from '../models/Order.js';
import { Restaurant } from '../models/Restaurant.js';

export const createReview = async (req, res, next) => {
  try {
    const { orderId, rating, comment } = req.body;

    if (!orderId || !rating) {
      return res.status(400).json({ success: false, message: 'OrderId and rating (1-5) are required' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Must be the customer who placed the order
    if (String(order.customer) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'You can only review your own orders' });
    }

    // Must be delivered
    if (order.status !== 'delivered') {
      return res.status(400).json({ success: false, message: 'You can only review orders that have been delivered' });
    }

    // Prevent duplicate reviews
    const existing = await Review.findOne({ order: order._id });
    if (existing) {
      return res.status(409).json({ success: false, message: 'A review has already been submitted for this order' });
    }

    const review = await Review.create({
      order: order._id,
      customer: req.user._id,
      restaurant: order.restaurant,
      rating: Math.min(5, Math.max(1, parseInt(rating, 10))),
      comment: comment ? String(comment).trim().slice(0, 1000) : ''
    });

    order.hasReview = true;
    await order.save();

    // Recalculate restaurant aggregate rating
    const reviews = await Review.find({ restaurant: order.restaurant, isPublic: true });
    const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    await Restaurant.findByIdAndUpdate(order.restaurant, {
      $set: {
        ratingAverage: parseFloat(avg.toFixed(1)),
        ratingCount: reviews.length
      }
    });

    res.status(201).json({ success: true, review });
  } catch (err) {
    next(err);
  }
};

export const getRestaurantReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ restaurant: req.params.restaurantId, isPublic: true })
      .sort({ createdAt: -1 })
      .populate('customer', 'name avatar');
    res.json({ success: true, count: reviews.length, reviews });
  } catch (err) {
    next(err);
  }
};
