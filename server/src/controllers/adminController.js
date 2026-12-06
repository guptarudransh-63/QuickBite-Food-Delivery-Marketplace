import { User } from '../models/User.js';
import { Restaurant } from '../models/Restaurant.js';
import { Order } from '../models/Order.js';
import { AuditLog } from '../models/AuditLog.js';
import { executeRefund } from '../services/refundService.js';

export const getAdminDashboard = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalRestaurants = await Restaurant.countDocuments();
    const totalOrders = await Order.countDocuments();

    const orders = await Order.find({ status: { $ne: 'cancelled' } });
    const platformGMVCents = orders.reduce((sum, o) => sum + (o.pricingSnapshot?.totalCents || 0), 0);
    const platformRevenueCents = orders.reduce((sum, o) => sum + (o.pricingSnapshot?.serviceFeeCents || 0), 0);

    const activeDrivers = await User.countDocuments({
      roles: 'delivery_partner',
      'deliveryPartnerProfile.isOnline': true
    });

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalRestaurants,
        totalOrders,
        platformGMVCents,
        platformRevenueCents,
        activeDrivers
      }
    });
  } catch (err) {
    next(err);
  }
};

export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, users });
  } catch (err) {
    next(err);
  }
};

export const updateUserRoles = async (req, res, next) => {
  try {
    const { roles, isActive } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (roles) user.roles = roles;
    if (isActive !== undefined) user.isActive = isActive;

    await user.save();
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

export const getAllRestaurants = async (req, res, next) => {
  try {
    const restaurants = await Restaurant.find().populate('owner', 'name email').sort({ createdAt: -1 });
    res.json({ success: true, count: restaurants.length, restaurants });
  } catch (err) {
    next(err);
  }
};

export const toggleRestaurantPublish = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }
    restaurant.isPublished = !restaurant.isPublished;
    await restaurant.save();
    res.json({ success: true, restaurant });
  } catch (err) {
    next(err);
  }
};

export const issueAdminRefund = async (req, res, next) => {
  try {
    const { amountCents, reason } = req.body;
    const result = await executeRefund({
      orderId: req.params.orderId,
      amountCents,
      reason: reason || 'Discretionary administrative refund',
      actorId: req.user._id,
      actorRole: 'admin'
    });
    res.json({ success: true, message: 'Refund issued successfully', ...result });
  } catch (err) {
    next(err);
  }
};

export const getAuditLogs = async (req, res, next) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100).populate('actorId', 'name email');
    res.json({ success: true, count: logs.length, logs });
  } catch (err) {
    next(err);
  }
};
