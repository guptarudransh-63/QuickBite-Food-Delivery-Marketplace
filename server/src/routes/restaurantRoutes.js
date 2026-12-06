import express from 'express';
import {
  getRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  getMyRestaurants,
  getRestaurantAnalytics,
  createCategory,
  createMenuItem,
  updateMenuItem,
  toggleItemAvailability
} from '../controllers/restaurantController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();

// Public discovery
router.get('/', getRestaurants);
router.get('/:id', getRestaurantById);

// Restaurant owners & staff
router.get('/my/managed', requireAuth, requireRoles('restaurant_owner', 'restaurant_staff', 'admin'), getMyRestaurants);
router.post('/', requireAuth, requireRoles('restaurant_owner', 'admin'), createRestaurant);
router.put('/:id', requireAuth, requireRoles('restaurant_owner', 'restaurant_staff', 'admin'), updateRestaurant);
router.get('/:id/analytics', requireAuth, requireRoles('restaurant_owner', 'restaurant_staff', 'admin'), getRestaurantAnalytics);

// Menu management
router.post('/:restaurantId/categories', requireAuth, requireRoles('restaurant_owner', 'restaurant_staff', 'admin'), createCategory);
router.post('/:restaurantId/items', requireAuth, requireRoles('restaurant_owner', 'restaurant_staff', 'admin'), createMenuItem);
router.put('/items/:id', requireAuth, requireRoles('restaurant_owner', 'restaurant_staff', 'admin'), updateMenuItem);
router.patch('/items/:id/availability', requireAuth, requireRoles('restaurant_owner', 'restaurant_staff', 'admin'), toggleItemAvailability);

export default router;
