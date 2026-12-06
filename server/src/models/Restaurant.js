import mongoose from 'mongoose';

const operatingHourSchema = new mongoose.Schema({
  day: {
    type: String,
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    required: true
  },
  openTime: { type: String, default: '09:00' }, // HH:mm format
  closeTime: { type: String, default: '22:00' },
  isOpen: { type: Boolean, default: true }
});

const restaurantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Restaurant name is required'],
      trim: true,
      maxlength: 120
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    staff: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    description: {
      type: String,
      trim: true,
      default: ''
    },
    cuisines: {
      type: [String],
      required: true,
      default: ['American']
    },
    bannerUrl: {
      type: String,
      default: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80'
    },
    logoUrl: {
      type: String,
      default: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=200&q=80'
    },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      zipCode: { type: String, required: true }
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
        default: [-73.985130, 40.748817]
      }
    },
    deliveryRadiusKm: {
      type: Number,
      default: 10.0,
      min: 0.5,
      max: 50.0
    },
    deliveryFeeCents: {
      type: Number,
      default: 299, // $2.99
      min: 0
    },
    minOrderCents: {
      type: Number,
      default: 1000, // $10.00
      min: 0
    },
    prepTimeEstimateMinutes: {
      type: Number,
      default: 25,
      min: 5,
      max: 120
    },
    isAcceptingOrders: {
      type: Boolean,
      default: true
    },
    isPublished: {
      type: Boolean,
      default: true
    },
    operatingHours: [operatingHourSchema],
    ratingAverage: {
      type: Number,
      default: 4.8,
      min: 1.0,
      max: 5.0
    },
    ratingCount: {
      type: Number,
      default: 0
    },
    priceTier: {
      type: String,
      enum: ['$', '$$', '$$$', '$$$$'],
      default: '$$'
    }
  },
  {
    timestamps: true
  }
);

restaurantSchema.index({ location: '2dsphere' });
restaurantSchema.index({ isPublished: 1, isAcceptingOrders: 1 });

export const Restaurant = mongoose.model('Restaurant', restaurantSchema);
