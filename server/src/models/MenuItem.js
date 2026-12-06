import mongoose from 'mongoose';

const customizationOptionSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  priceDeltaCents: { type: Number, default: 0, min: 0 },
  isDefault: { type: Boolean, default: false }
});

const customizationGroupSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  required: { type: Boolean, default: false },
  minSelections: { type: Number, default: 0, min: 0 },
  maxSelections: { type: Number, default: 1, min: 1 },
  options: [customizationOptionSchema]
});

const menuItemSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuCategory',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      maxlength: 120
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    basePriceCents: {
      type: Number,
      required: [true, 'Base price is required'],
      min: [0, 'Price must be positive']
    },
    imageUrl: {
      type: String,
      default: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
    prepTimeMinutes: {
      type: Number,
      default: 15
    },
    dietaryFlags: {
      isVegetarian: { type: Boolean, default: false },
      isVegan: { type: Boolean, default: false },
      isGlutenFree: { type: Boolean, default: false },
      isHalal: { type: Boolean, default: false },
      isSpicy: { type: Boolean, default: false }
    },
    allergens: {
      type: [String],
      default: []
    },
    customizationGroups: [customizationGroupSchema],
    displayOrder: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

menuItemSchema.index({ restaurant: 1, isAvailable: 1 });

export const MenuItem = mongoose.model('MenuItem', menuItemSchema);
