import express from 'express';
import authRoutes from './authRoutes.js';
import addressRoutes from './addressRoutes.js';
import restaurantRoutes from './restaurantRoutes.js';
import cartRoutes from './cartRoutes.js';
import orderRoutes from './orderRoutes.js';
import reviewRoutes from './reviewRoutes.js';
import promotionRoutes from './promotionRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/addresses', addressRoutes);
router.use('/restaurants', restaurantRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/reviews', reviewRoutes);
router.use('/promotions', promotionRoutes);
router.use('/admin', adminRoutes);

// System health check
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'QuickBite API',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

export default router;
