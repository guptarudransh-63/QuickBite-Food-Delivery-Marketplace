import mongoose from 'mongoose';

const promotionSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    discountType: {
      type: String,
      enum: ['percentage', 'fixed'],
      required: true
    },
    discountValue: {
      type: Number,
      required: true,
      min: 1
    },
    minOrderCents: {
      type: Number,
      default: 0
    },
    maxDiscountCents: {
      type: Number,
      default: 0 // 0 means no cap
    },
    startDate: {
      type: Date,
      default: Date.now
    },
    endDate: {
      type: Date,
      required: true
    },
    usageLimit: {
      type: Number,
      default: 1000
    },
    usageCount: {
      type: Number,
      default: 0
    },
    perUserLimit: {
      type: Number,
      default: 1
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      default: null // null means platform-wide
    },
    isActive: {
      type: Boolean,
      default: true
    },
    usedBy: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
      usedAt: { type: Date, default: Date.now }
    }]
  },
  {
    timestamps: true
  }
);

promotionSchema.index({ code: 1, isActive: 1 });

export const Promotion = mongoose.model('Promotion', promotionSchema);
