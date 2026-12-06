import express from 'express';
import {
  getAdminDashboard,
  getAllUsers,
  updateUserRoles,
  getAllRestaurants,
  toggleRestaurantPublish,
  issueAdminRefund,
  getAuditLogs
} from '../controllers/adminController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();

router.use(requireAuth, requireRoles('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', getAllUsers);
router.put('/users/:id', updateUserRoles);
router.get('/restaurants', getAllRestaurants);
router.put('/restaurants/:id/toggle-publish', toggleRestaurantPublish);
router.post('/orders/:orderId/refund', issueAdminRefund);
router.get('/audit-logs', getAuditLogs);

export default router;
