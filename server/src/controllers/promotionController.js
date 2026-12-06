import { Promotion } from '../models/Promotion.js';

export const getActivePromotions = async (req, res, next) => {
  try {
    const now = new Date();
    const promotions = await Promotion.find({
      isActive: true,
      startDate: { $lte: now },
      endDate: { $gte: now }
    }).select('-usedBy');

    res.json({ success: true, count: promotions.length, promotions });
  } catch (err) {
    next(err);
  }
};

export const createPromotion = async (req, res, next) => {
  try {
    const promotion = await Promotion.create({
      ...req.body,
      code: req.body.code.toUpperCase()
    });
    res.status(201).json({ success: true, promotion });
  } catch (err) {
    next(err);
  }
};
