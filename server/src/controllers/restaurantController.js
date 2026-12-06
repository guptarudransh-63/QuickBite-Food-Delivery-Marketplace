import { Restaurant } from '../models/Restaurant.js';
import { MenuCategory } from '../models/MenuCategory.js';
import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';

export const getRestaurants = async (req, res, next) => {
  try {
    const { search, cuisine, minRating, maxDeliveryFee, sort, isAcceptingOnly } = req.query;

    const query = { isPublished: true };

    if (isAcceptingOnly === 'true') {
      query.isAcceptingOrders = true;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { cuisines: { $in: [new RegExp(search, 'i')] } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    if (cuisine && cuisine !== 'All') {
      query.cuisines = { $in: [new RegExp(`^${cuisine}$`, 'i')] };
    }

    if (minRating) {
      query.ratingAverage = { $gte: parseFloat(minRating) };
    }

    if (maxDeliveryFee) {
      query.deliveryFeeCents = { $lte: parseInt(maxDeliveryFee, 10) * 100 };
    }

    let sortOption = { ratingAverage: -1 };
    if (sort === 'delivery_time') {
      sortOption = { prepTimeEstimateMinutes: 1 };
    } else if (sort === 'delivery_fee') {
      sortOption = { deliveryFeeCents: 1 };
    } else if (sort === 'rating') {
      sortOption = { ratingAverage: -1 };
    }

    const restaurants = await Restaurant.find(query).sort(sortOption).populate('owner', 'name email');
    res.json({ success: true, count: restaurants.length, restaurants });
  } catch (err) {
    next(err);
  }
};

export const getRestaurantById = async (req, res, next) => {
  try {
    const { id } = req.params;
    let restaurant = null;

    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      restaurant = await Restaurant.findById(id).populate('owner', 'name email');
    } else {
      restaurant = await Restaurant.findOne({ slug: id }).populate('owner', 'name email');
    }

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    // Fetch categories and items
    const categories = await MenuCategory.find({ restaurant: restaurant._id, isActive: true }).sort({ displayOrder: 1 });
    const items = await MenuItem.find({ restaurant: restaurant._id }).sort({ displayOrder: 1 });

    // Group items by category
    const menu = categories.map(cat => ({
      _id: cat._id,
      name: cat.name,
      description: cat.description,
      items: items.filter(item => String(item.category) === String(cat._id))
    }));

    res.json({
      success: true,
      restaurant,
      menu
    });
  } catch (err) {
    next(err);
  }
};

export const createRestaurant = async (req, res, next) => {
  try {
    const {
      name,
      slug,
      description,
      cuisines,
      bannerUrl,
      logoUrl,
      address,
      coordinates,
      deliveryFeeCents,
      minOrderCents,
      prepTimeEstimateMinutes,
      deliveryRadiusKm,
      operatingHours
    } = req.body;

    const autoSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    const restaurant = await Restaurant.create({
      name,
      slug: autoSlug,
      owner: req.user._id,
      description: description || '',
      cuisines: cuisines || ['American'],
      bannerUrl: bannerUrl || undefined,
      logoUrl: logoUrl || undefined,
      address: address || { street: '123 Main St', city: 'New York', state: 'NY', zipCode: '10001' },
      location: {
        type: 'Point',
        coordinates: coordinates || [-73.985130, 40.748817]
      },
      deliveryFeeCents: deliveryFeeCents || 299,
      minOrderCents: minOrderCents || 1000,
      prepTimeEstimateMinutes: prepTimeEstimateMinutes || 25,
      deliveryRadiusKm: deliveryRadiusKm || 10,
      operatingHours: operatingHours || []
    });

    res.status(201).json({ success: true, restaurant });
  } catch (err) {
    next(err);
  }
};

export const updateRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    // Role check: must be owner, staff, or admin
    const isOwner = String(restaurant.owner) === String(req.user._id);
    const isStaff = restaurant.staff?.some(s => String(s) === String(req.user._id));
    const isAdmin = req.user.roles.includes('admin');

    if (!isOwner && !isStaff && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this restaurant' });
    }

    Object.assign(restaurant, req.body);
    await restaurant.save();

    res.json({ success: true, restaurant });
  } catch (err) {
    next(err);
  }
};

export const getMyRestaurants = async (req, res, next) => {
  try {
    const restaurants = await Restaurant.find({
      $or: [{ owner: req.user._id }, { staff: req.user._id }]
    });
    res.json({ success: true, restaurants });
  } catch (err) {
    next(err);
  }
};

export const getRestaurantAnalytics = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    const orders = await Order.find({ restaurant: restaurant._id, status: { $ne: 'cancelled' } });

    const totalOrders = orders.length;
    const completedOrders = orders.filter(o => o.status === 'delivered').length;
    const totalRevenueCents = orders
      .filter(o => ['delivered', 'on_the_way', 'picked_up', 'ready_for_pickup', 'preparing', 'accepted'].includes(o.status))
      .reduce((acc, o) => acc + (o.pricingSnapshot?.subtotalCents || 0), 0);

    // Recent orders
    const recentOrders = await Order.find({ restaurant: restaurant._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('customer', 'name phone');

    res.json({
      success: true,
      analytics: {
        totalOrders,
        completedOrders,
        totalRevenueCents,
        averageOrderValueCents: totalOrders > 0 ? Math.round(totalRevenueCents / totalOrders) : 0,
        recentOrders
      }
    });
  } catch (err) {
    next(err);
  }
};

// Menu Category & Item Controllers
export const createCategory = async (req, res, next) => {
  try {
    const category = await MenuCategory.create({
      restaurant: req.params.restaurantId,
      name: req.body.name,
      description: req.body.description || '',
      displayOrder: req.body.displayOrder || 0
    });
    res.status(201).json({ success: true, category });
  } catch (err) {
    next(err);
  }
};

export const createMenuItem = async (req, res, next) => {
  try {
    const item = await MenuItem.create({
      restaurant: req.params.restaurantId,
      ...req.body
    });
    res.status(201).json({ success: true, item });
  } catch (err) {
    next(err);
  }
};

export const updateMenuItem = async (req, res, next) => {
  try {
    const item = await MenuItem.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!item) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }
    res.json({ success: true, item });
  } catch (err) {
    next(err);
  }
};

export const toggleItemAvailability = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }
    item.isAvailable = req.body.isAvailable !== undefined ? req.body.isAvailable : !item.isAvailable;
    await item.save();
    res.json({ success: true, item });
  } catch (err) {
    next(err);
  }
};
