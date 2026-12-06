import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 100
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    roles: {
      type: [String],
      enum: ['customer', 'restaurant_owner', 'restaurant_staff', 'delivery_partner', 'admin'],
      default: ['customer']
    },
    avatar: {
      type: String,
      default: ''
    },
    isActive: {
      type: Boolean,
      default: true
    },
    defaultAddress: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Address'
    },
    deliveryPartnerProfile: {
      isOnline: { type: Boolean, default: false },
      vehicleType: { type: String, enum: ['bicycle', 'e-bike', 'motorcycle', 'car'], default: 'car' },
      currentLocation: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [-73.985130, 40.748817] } // [longitude, latitude]
      },
      currentOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
      rating: { type: Number, default: 5.0, min: 1, max: 5 },
      totalDeliveries: { type: Number, default: 0 }
    }
  },
  {
    timestamps: true
  }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.model('User', userSchema);
