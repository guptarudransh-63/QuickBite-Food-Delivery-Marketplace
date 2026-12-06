import { User } from '../models/User.js';
import { generateToken } from '../middleware/auth.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists' });
    }

    const roles = ['customer'];
    if (role && ['restaurant_owner', 'delivery_partner'].includes(role)) {
      roles.push(role);
    }

    const user = await User.create({
      name,
      email,
      password,
      phone: phone || '',
      roles
    });

    const token = generateToken(user);
    res.cookie('quickbite_token', token, COOKIE_OPTIONS);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        roles: user.roles,
        avatar: user.avatar,
        deliveryPartnerProfile: user.deliveryPartnerProfile
      }
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = generateToken(user);
    res.cookie('quickbite_token', token, COOKIE_OPTIONS);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        roles: user.roles,
        avatar: user.avatar,
        deliveryPartnerProfile: user.deliveryPartnerProfile
      }
    });
  } catch (err) {
    next(err);
  }
};

export const logout = (req, res) => {
  res.clearCookie('quickbite_token', COOKIE_OPTIONS);
  res.json({ success: true, message: 'Logged out successfully' });
};

export const getMe = async (req, res) => {
  res.json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone,
      roles: req.user.roles,
      avatar: req.user.avatar,
      deliveryPartnerProfile: req.user.deliveryPartnerProfile
    }
  });
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, avatar, vehicleType } = req.body;
    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (avatar !== undefined) user.avatar = avatar;
    if (vehicleType && user.roles.includes('delivery_partner')) {
      user.deliveryPartnerProfile.vehicleType = vehicleType;
    }

    await user.save();

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        roles: user.roles,
        avatar: user.avatar,
        deliveryPartnerProfile: user.deliveryPartnerProfile
      }
    });
  } catch (err) {
    next(err);
  }
};

export const switchRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const validRoles = ['customer', 'restaurant_owner', 'delivery_partner', 'admin'];

    if (!validRoles.includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    const user = await User.findById(req.user._id);
    if (!user.roles.includes(role)) {
      user.roles.push(role);
      await user.save();
    }

    const token = generateToken(user);
    res.cookie('quickbite_token', token, COOKIE_OPTIONS);

    res.json({
      success: true,
      activeRole: role,
      roles: user.roles,
      token
    });
  } catch (err) {
    next(err);
  }
};
