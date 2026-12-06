import express from 'express';
import {
  checkout,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getRestaurantOrders,
  acceptOrder,
  rejectOrder,
  markPreparing,
  markReadyForPickup,
  getDeliveryOffers,
  acceptDeliveryJob,
  confirmPickup,
  markEnRoute,
  completeDelivery,
  reorder
} from '../controllers/orderController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();

router.use(requireAuth);

// Customer checkout & orders
router.post('/checkout', checkout);
router.get('/my', getMyOrders);
router.get('/:id', getOrderById);
router.post('/:id/cancel', cancelOrder);
router.post('/:id/reorder', reorder);

// Restaurant order operations
router.get('/restaurant/:restaurantId', requireRoles('restaurant_owner', 'restaurant_staff', 'admin'), getRestaurantOrders);
router.put('/:id/accept', requireRoles('restaurant_owner', 'restaurant_staff', 'admin'), acceptOrder);
router.put('/:id/reject', requireRoles('restaurant_owner', 'restaurant_staff', 'admin'), rejectOrder);
router.put('/:id/preparing', requireRoles('restaurant_owner', 'restaurant_staff', 'admin'), markPreparing);
router.put('/:id/ready', requireRoles('restaurant_owner', 'restaurant_staff', 'admin'), markReadyForPickup);

// Delivery partner workflows
router.get('/delivery/offers', requireRoles('delivery_partner', 'admin'), getDeliveryOffers);
router.put('/delivery/:id/accept', requireRoles('delivery_partner', 'admin'), acceptDeliveryJob);
router.put('/delivery/:id/pickup', requireRoles('delivery_partner', 'admin'), confirmPickup);
router.put('/delivery/:id/en-route', requireRoles('delivery_partner', 'admin'), markEnRoute);
router.put('/delivery/:id/deliver', requireRoles('delivery_partner', 'admin'), completeDelivery);

export default router;
