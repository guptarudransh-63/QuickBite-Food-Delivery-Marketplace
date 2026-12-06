import mongoose from 'mongoose';

const orderItemOptionSchema = new mongoose.Schema({
  groupName: { type: String, required: true },
  optionName: { type: String, required: true },
  priceDeltaCents: { type: Number, default: 0 }
});

const orderItemSchema = new mongoose.Schema({
  menuItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MenuItem'
  },
  name: { type: String, required: true },
  basePriceCents: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
  selectedOptions: [orderItemOptionSchema],
  itemTotalCents: { type: Number, required: true },
  specialInstructions: { type: String, default: '' }
});

const stateHistorySchema = new mongoose.Schema({
  fromState: { type: String, required: true },
  toState: { type: String, required: true },
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  actorRole: { type: String, required: true },
  reason: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now }
});

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true
    },
    deliveryPartner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    items: [orderItemSchema],
    deliveryAddress: {
      street: { type: String, required: true },
      apartment: { type: String, default: '' },
      city: { type: String, required: true },
      state: { type: String, required: true },
      zipCode: { type: String, required: true },
      coordinates: { type: [Number], required: true }, // [lng, lat]
      deliveryInstructions: { type: String, default: '' }
    },
    pricingSnapshot: {
      subtotalCents: { type: Number, required: true },
      discountCents: { type: Number, default: 0 },
      deliveryFeeCents: { type: Number, required: true },
      serviceFeeCents: { type: Number, required: true },
      taxCents: { type: Number, required: true },
      tipCents: { type: Number, default: 0 },
      totalCents: { type: Number, required: true },
      promoCodeApplied: { type: String, default: null }
    },
    status: {
      type: String,
      enum: [
        'pending_payment',
        'placed',
        'accepted',
        'preparing',
        'ready_for_pickup',
        'delivery_assigned',
        'picked_up',
        'on_the_way',
        'delivered',
        'cancellation_requested',
        'cancelled',
        'payment_failed',
        'refund_pending',
        'refunded'
      ],
      default: 'placed',
      index: true
    },
    stateHistory: [stateHistorySchema],
    payment: {
      method: { type: String, enum: ['card', 'cash_on_delivery', 'mock_gateway'], default: 'card' },
      provider: { type: String, default: 'stripe_mock' },
      transactionId: { type: String, default: '' },
      status: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'paid' },
      paidAt: { type: Date, default: null },
      idempotencyKey: { type: String, index: true, sparse: true }
    },
    refund: {
      amountCents: { type: Number, default: 0 },
      reason: { type: String, default: '' },
      status: { type: String, enum: ['none', 'pending', 'processed', 'rejected'], default: 'none' },
      processedAt: { type: Date, default: null }
    },
    prepTimeMinutes: {
      type: Number,
      default: 25
    },
    estimatedDeliveryAt: {
      type: Date
    },
    assignedAt: { type: Date, default: null },
    pickedUpAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    hasReview: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ restaurant: 1, status: 1 });
orderSchema.index({ deliveryPartner: 1, status: 1 });

export const Order = mongoose.model('Order', orderSchema);
