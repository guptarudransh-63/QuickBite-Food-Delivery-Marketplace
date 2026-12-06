import express from 'express';
import { createReview, getRestaurantReviews } from '../controllers/reviewController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/restaurant/:restaurantId', getRestaurantReviews);
router.post('/', requireAuth, createReview);

export default router;
