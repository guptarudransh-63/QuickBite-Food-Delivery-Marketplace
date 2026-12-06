import express from 'express';
import { getActivePromotions, createPromotion } from '../controllers/promotionController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();

router.get('/active', getActivePromotions);
router.post('/', requireAuth, requireRoles('admin'), createPromotion);

export default router;
