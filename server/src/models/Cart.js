import mongoose from 'mongoose';

const cartItemOptionSchema = new mongoose.Schema({
  groupName: { type: String, required: true },
  optionName: { type: String, required: true },
  priceDeltaCents: { type: Number, default: 0 }
});

const cartItemSchema = new mongoose.Schema({
  menuItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MenuItem',
    required: true
  },
  name: { type: String, required: true },
  basePriceCents: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1, default: 1 },
  selectedOptions: [cartItemOptionSchema],
  itemTotalCents: { type: Number, required: true },
  specialInstructions: { type: String, maxlength: 200, default: '' }
});

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      default: null
    },
    items: [cartItemSchema],
    appliedPromoCode: {
      type: String,
      default: null
    },
    tipCents: {
      type: Number,
      default: 200 // $2.00 default tip
    }
  },
  {
    timestamps: true
  }
);

export const Cart = mongoose.model('Cart', cartSchema);
