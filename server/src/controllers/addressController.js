import { Address } from '../models/Address.js';

export const getAddresses = async (req, res, next) => {
  try {
    const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 });
    res.json({ success: true, addresses });
  } catch (err) {
    next(err);
  }
};

export const createAddress = async (req, res, next) => {
  try {
    const { title, street, apartment, city, state, zipCode, coordinates, deliveryInstructions, isDefault } = req.body;

    if (isDefault) {
      await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
    }

    // Default coordinates (NYC Manhattan center if not supplied)
    const coords = Array.isArray(coordinates) && coordinates.length === 2 ? coordinates : [-73.985130, 40.748817];

    const address = await Address.create({
      user: req.user._id,
      title: title || 'Home',
      street,
      apartment: apartment || '',
      city,
      state,
      zipCode,
      location: {
        type: 'Point',
        coordinates: coords
      },
      deliveryInstructions: deliveryInstructions || '',
      isDefault: Boolean(isDefault)
    });

    res.status(201).json({ success: true, address });
  } catch (err) {
    next(err);
  }
};

export const updateAddress = async (req, res, next) => {
  try {
    const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
    if (!address) {
      return res.status(404).json({ success: false, message: 'Address not found' });
    }

    const { title, street, apartment, city, state, zipCode, coordinates, deliveryInstructions, isDefault } = req.body;

    if (isDefault) {
      await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
      address.isDefault = true;
    }

    if (title) address.title = title;
    if (street) address.street = street;
    if (apartment !== undefined) address.apartment = apartment;
    if (city) address.city = city;
    if (state) address.state = state;
    if (zipCode) address.zipCode = zipCode;
    if (deliveryInstructions !== undefined) address.deliveryInstructions = deliveryInstructions;
    if (Array.isArray(coordinates) && coordinates.length === 2) {
      address.location.coordinates = coordinates;
    }

    await address.save();
    res.json({ success: true, address });
  } catch (err) {
    next(err);
  }
};

export const deleteAddress = async (req, res, next) => {
  try {
    const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!address) {
      return res.status(404).json({ success: false, message: 'Address not found' });
    }
    res.json({ success: true, message: 'Address deleted successfully' });
  } catch (err) {
    next(err);
  }
};

export const setDefaultAddress = async (req, res, next) => {
  try {
    await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
    const address = await Address.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: { isDefault: true } },
      { new: true }
    );
    if (!address) {
      return res.status(404).json({ success: false, message: 'Address not found' });
    }
    res.json({ success: true, address });
  } catch (err) {
    next(err);
  }
};
