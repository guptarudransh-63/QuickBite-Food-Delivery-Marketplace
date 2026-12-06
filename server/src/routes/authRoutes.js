import express from 'express';
import { register, login, logout, getMe, updateProfile, switchRole } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);
router.put('/profile', requireAuth, updateProfile);
router.post('/switch-role', requireAuth, switchRole);

export default router;
