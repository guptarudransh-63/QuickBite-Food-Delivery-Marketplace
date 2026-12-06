import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from '../models/User.js';
import { Address } from '../models/Address.js';
import { Restaurant } from '../models/Restaurant.js';
import { MenuCategory } from '../models/MenuCategory.js';
import { MenuItem } from '../models/MenuItem.js';
import { Promotion } from '../models/Promotion.js';
import { Order } from '../models/Order.js';
import { Review } from '../models/Review.js';

dotenv.config();

export const seedDatabase = async () => {
  try {
    console.log('🔄 Cleaning existing collections...');
    await Promise.all([
      User.deleteMany({}),
      Address.deleteMany({}),
      Restaurant.deleteMany({}),
      MenuCategory.deleteMany({}),
      MenuItem.deleteMany({}),
      Promotion.deleteMany({}),
      Order.deleteMany({}),
      Review.deleteMany({})
    ]);

    console.log('👤 Creating seed users across all roles...');
    // 1. Users
    const password = 'Password123!';

    const customer = await User.create({
      name: 'Sarah Jenkins',
      email: 'customer@quickbite.com',
      password,
      phone: '+1 (555) 234-5678',
      roles: ['customer'],
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80'
    });

    const burgerOwner = await User.create({
      name: 'Chef Marcus Vance',
      email: 'owner.burger@quickbite.com',
      password,
      phone: '+1 (555) 345-6789',
      roles: ['restaurant_owner'],
      avatar: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=150&q=80'
    });

    const pizzaOwner = await User.create({
      name: 'Marco Bellini',
      email: 'owner.pizza@quickbite.com',
      password,
      phone: '+1 (555) 456-7890',
      roles: ['restaurant_owner'],
      avatar: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=150&q=80'
    });

    const sushiOwner = await User.create({
      name: 'Chef Kenji Sato',
      email: 'owner.sushi@quickbite.com',
      password,
      phone: '+1 (555) 567-8901',
      roles: ['restaurant_owner'],
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80'
    });

    const driverAlex = await User.create({
      name: 'Alex Rivera',
      email: 'driver.alex@quickbite.com',
      password,
      phone: '+1 (555) 678-9012',
      roles: ['delivery_partner'],
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
      deliveryPartnerProfile: {
        isOnline: true,
        vehicleType: 'car',
        currentLocation: { type: 'Point', coordinates: [-73.9855, 40.7484] },
        rating: 4.9,
        totalDeliveries: 142
      }
    });

    const driverSam = await User.create({
      name: 'Sam Taylor',
      email: 'driver.sam@quickbite.com',
      password,
      phone: '+1 (555) 789-0123',
      roles: ['delivery_partner'],
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      deliveryPartnerProfile: {
        isOnline: true,
        vehicleType: 'e-bike',
        currentLocation: { type: 'Point', coordinates: [-73.9902, 40.7512] },
        rating: 4.8,
        totalDeliveries: 98
      }
    });

    const admin = await User.create({
      name: 'QuickBite Admin',
      email: 'admin@quickbite.com',
      password,
      phone: '+1 (555) 999-0000',
      roles: ['admin'],
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'
    });

    // 2. Customer Saved Addresses
    const customerHome = await Address.create({
      user: customer._id,
      title: 'Home',
      street: '350 5th Ave',
      apartment: 'Apt 14B',
      city: 'New York',
      state: 'NY',
      zipCode: '10118',
      location: { type: 'Point', coordinates: [-73.9857, 40.7484] },
      deliveryInstructions: 'Ring buzzer 14B. Leave at door if no answer.',
      isDefault: true
    });

    const customerWork = await Address.create({
      user: customer._id,
      title: 'Work',
      street: '111 8th Ave',
      apartment: 'Suite 400',
      city: 'New York',
      state: 'NY',
      zipCode: '10011',
      location: { type: 'Point', coordinates: [-74.0028, 40.7405] },
      deliveryInstructions: 'Meet in lobby security desk.',
      isDefault: false
    });

    customer.defaultAddress = customerHome._id;
    await customer.save();

    console.log('🍽️ Creating restaurants and menus...');
    // 3. Restaurants
    const standardHours = [
      { day: 'Monday', openTime: '10:00', closeTime: '23:00', isOpen: true },
      { day: 'Tuesday', openTime: '10:00', closeTime: '23:00', isOpen: true },
      { day: 'Wednesday', openTime: '10:00', closeTime: '23:00', isOpen: true },
      { day: 'Thursday', openTime: '10:00', closeTime: '23:00', isOpen: true },
      { day: 'Friday', openTime: '10:00', closeTime: '23:59', isOpen: true },
      { day: 'Saturday', openTime: '11:00', closeTime: '23:59', isOpen: true },
      { day: 'Sunday', openTime: '11:00', closeTime: '22:00', isOpen: true }
    ];

    // Restaurant 1: Firehouse Smash Burgers
    const burgerRest = await Restaurant.create({
      name: 'Firehouse Smash Burgers',
      slug: 'firehouse-smash-burgers',
      owner: burgerOwner._id,
      description: 'Artisanal double smash burgers, golden waffle fries, and hand-spun milkshakes made from 100% pasture-raised Black Angus beef.',
      cuisines: ['Burgers', 'American', 'Comfort Food'],
      bannerUrl: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=200&q=80',
      address: { street: '245 W 29th St', city: 'New York', state: 'NY', zipCode: '10001' },
      location: { type: 'Point', coordinates: [-73.9934, 40.7492] },
      deliveryFeeCents: 199,
      minOrderCents: 1200,
      prepTimeEstimateMinutes: 20,
      deliveryRadiusKm: 8,
      ratingAverage: 4.8,
      ratingCount: 382,
      priceTier: '$$',
      isAcceptingOrders: true,
      isPublished: true,
      operatingHours: standardHours
    });

    // Categories for Burger Rest
    const bCatBurgers = await MenuCategory.create({
      restaurant: burgerRest._id,
      name: 'Signature Smash Burgers',
      description: 'Served on toasted brioche buns with house special sauce',
      displayOrder: 1
    });

    const bCatSides = await MenuCategory.create({
      restaurant: burgerRest._id,
      name: 'Crispy Sides & Fries',
      description: 'Fried to golden perfection in peanut oil',
      displayOrder: 2
    });

    const bCatDrinks = await MenuCategory.create({
      restaurant: burgerRest._id,
      name: 'Shakes & Refreshments',
      description: 'Craft sodas and rich custard milkshakes',
      displayOrder: 3
    });

    // Items for Burger Rest
    await MenuItem.create({
      restaurant: burgerRest._id,
      category: bCatBurgers._id,
      name: 'The Classic Double Smash',
      description: 'Two smash patties, aged American cheese, caramelized onions, house pickles, and signature firehouse sauce on brioche.',
      basePriceCents: 1299,
      imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      prepTimeMinutes: 15,
      dietaryFlags: { isHalal: true },
      allergens: ['Dairy', 'Gluten'],
      customizationGroups: [
        {
          name: 'Patty Size',
          required: true,
          minSelections: 1,
          maxSelections: 1,
          options: [
            { name: 'Double Patty (Standard)', priceDeltaCents: 0, isDefault: true },
            { name: 'Triple Patty (+4oz Beef)', priceDeltaCents: 350, isDefault: false }
          ]
        },
        {
          name: 'Cheese Selection',
          required: true,
          minSelections: 1,
          maxSelections: 1,
          options: [
            { name: 'Aged Yellow American', priceDeltaCents: 0, isDefault: true },
            { name: 'Smoked White Cheddar', priceDeltaCents: 100, isDefault: false },
            { name: 'Pepper Jack', priceDeltaCents: 100, isDefault: false }
          ]
        },
        {
          name: 'Add-Ons',
          required: false,
          minSelections: 0,
          maxSelections: 3,
          options: [
            { name: 'Crisp Applewood Bacon', priceDeltaCents: 225, isDefault: false },
            { name: 'Fried Jalapeño Crisps', priceDeltaCents: 125, isDefault: false },
            { name: 'Extra House Sauce Cup', priceDeltaCents: 75, isDefault: false }
          ]
        }
      ]
    });

    await MenuItem.create({
      restaurant: burgerRest._id,
      category: bCatBurgers._id,
      name: 'Truffle Mushroom Swiss Burger',
      description: 'Seared Angus beef patty topped with sautéed wild mushrooms, melted Swiss cheese, and fragrant black truffle aioli.',
      basePriceCents: 1499,
      imageUrl: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      prepTimeMinutes: 18,
      dietaryFlags: {},
      allergens: ['Dairy', 'Gluten']
    });

    await MenuItem.create({
      restaurant: burgerRest._id,
      category: bCatSides._id,
      name: 'Cajun Seasoned Waffle Fries',
      description: 'Crispy criss-cut waffle fries dusted with house Louisiana cajun spice blend.',
      basePriceCents: 549,
      imageUrl: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      dietaryFlags: { isVegetarian: true, isVegan: true }
    });

    await MenuItem.create({
      restaurant: burgerRest._id,
      category: bCatDrinks._id,
      name: 'Salted Caramel Custard Shake',
      description: 'Creamy frozen vanilla custard blended with fleur de sel caramel and topped with whipped cream.',
      basePriceCents: 699,
      imageUrl: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      dietaryFlags: { isVegetarian: true }
    });

    // Restaurant 2: Artisan Crust Pizzeria
    const pizzaRest = await Restaurant.create({
      name: 'Artisan Crust Pizzeria',
      slug: 'artisan-crust-pizzeria',
      owner: pizzaOwner._id,
      description: 'Authentic wood-fired Neapolitan sourdough pizzas baked at 900°F using San Marzano tomatoes and fresh buffalo mozzarella.',
      cuisines: ['Pizza', 'Italian', 'Salads'],
      bannerUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1590947132387-155cc02f3212?auto=format&fit=crop&w=200&q=80',
      address: { street: '180 7th Ave', city: 'New York', state: 'NY', zipCode: '10011' },
      location: { type: 'Point', coordinates: [-73.9984, 40.7422] },
      deliveryFeeCents: 249,
      minOrderCents: 1500,
      prepTimeEstimateMinutes: 25,
      deliveryRadiusKm: 10,
      ratingAverage: 4.9,
      ratingCount: 512,
      priceTier: '$$',
      isAcceptingOrders: true,
      isPublished: true,
      operatingHours: standardHours
    });

    const pCatPizzas = await MenuCategory.create({
      restaurant: pizzaRest._id,
      name: 'Wood-Fired Pizzas (12")',
      description: 'Naturally fermented 48-hour dough baked with blistered crusts',
      displayOrder: 1
    });

    await MenuItem.create({
      restaurant: pizzaRest._id,
      category: pCatPizzas._id,
      name: 'Margherita D.O.P.',
      description: 'San Marzano D.O.P. tomatoes, fresh Fior di Latte mozzarella, organic basil, extra virgin olive oil, and sea salt.',
      basePriceCents: 1799,
      imageUrl: 'https://images.unsplash.com/photo-1604382355076-af4b0eb60143?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      dietaryFlags: { isVegetarian: true },
      customizationGroups: [
        {
          name: 'Crust Style',
          required: true,
          minSelections: 1,
          maxSelections: 1,
          options: [
            { name: 'Traditional Neapolitan', priceDeltaCents: 0, isDefault: true },
            { name: 'Gluten-Free Cauliflower Crust', priceDeltaCents: 350, isDefault: false }
          ]
        },
        {
          name: 'Cheese Level',
          required: false,
          minSelections: 0,
          maxSelections: 1,
          options: [
            { name: 'Extra Buffalo Mozzarella', priceDeltaCents: 250, isDefault: false }
          ]
        }
      ]
    });

    await MenuItem.create({
      restaurant: pizzaRest._id,
      category: pCatPizzas._id,
      name: 'Hot Honey Pepperoni Piccante',
      description: 'Spicy soppressata, cupping pepperoni, fresh mozzarella, finished with Mike’s Hot Honey and chili flakes.',
      basePriceCents: 2099,
      imageUrl: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      dietaryFlags: { isSpicy: true }
    });

    // Restaurant 3: Sakura Blossom Sushi & Ramen
    const sushiRest = await Restaurant.create({
      name: 'Sakura Blossom Sushi & Ramen',
      slug: 'sakura-blossom-sushi-ramen',
      owner: sushiOwner._id,
      description: 'Masterfully rolled maki, nigiri, and slow-simmered 18-hour tonkotsu broth ramen with fresh springy noodles.',
      cuisines: ['Japanese', 'Sushi', 'Ramen', 'Asian'],
      bannerUrl: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1611143669185-af224c5e3252?auto=format&fit=crop&w=200&q=80',
      address: { street: '420 Lexington Ave', city: 'New York', state: 'NY', zipCode: '10170' },
      location: { type: 'Point', coordinates: [-73.9754, 40.7523] },
      deliveryFeeCents: 349,
      minOrderCents: 2000,
      prepTimeEstimateMinutes: 30,
      deliveryRadiusKm: 12,
      ratingAverage: 4.9,
      ratingCount: 620,
      priceTier: '$$$',
      isAcceptingOrders: true,
      isPublished: true,
      operatingHours: standardHours
    });

    const sCatRamen = await MenuCategory.create({
      restaurant: sushiRest._id,
      name: 'Artisan Ramen',
      displayOrder: 1
    });

    await MenuItem.create({
      restaurant: sushiRest._id,
      category: sCatRamen._id,
      name: 'Signature Tonkotsu Black Garlic Ramen',
      description: 'Rich pork bone broth, tender chashu pork belly, ajitsuke tamago egg, wood ear mushroom, bamboo shoots, and roasted black garlic oil.',
      basePriceCents: 1850,
      imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      prepTimeMinutes: 20,
      customizationGroups: [
        {
          name: 'Noodle Firmness',
          required: true,
          minSelections: 1,
          maxSelections: 1,
          options: [
            { name: 'Medium (Standard)', priceDeltaCents: 0, isDefault: true },
            { name: 'Hard / Firm (Katame)', priceDeltaCents: 0, isDefault: false },
            { name: 'Soft (Yawarame)', priceDeltaCents: 0, isDefault: false }
          ]
        },
        {
          name: 'Spice Level',
          required: true,
          minSelections: 1,
          maxSelections: 1,
          options: [
            { name: 'Mild (No chili)', priceDeltaCents: 0, isDefault: true },
            { name: 'Spicy Level 1', priceDeltaCents: 50, isDefault: false },
            { name: 'Extra Spicy Level 3', priceDeltaCents: 100, isDefault: false }
          ]
        },
        {
          name: 'Extra Toppings',
          required: false,
          minSelections: 0,
          maxSelections: 4,
          options: [
            { name: 'Extra Nitamago (Marinated Egg)', priceDeltaCents: 200, isDefault: false },
            { name: 'Extra Chashu Pork (2 pcs)', priceDeltaCents: 400, isDefault: false }
          ]
        }
      ]
    });

    // 4. Promotions
    const oneMonthFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await Promotion.create([
      {
        code: 'WELCOME15',
        description: 'Get 15% off your order (Min order $20, max discount $10)',
        discountType: 'percentage',
        discountValue: 15,
        minOrderCents: 2000,
        maxDiscountCents: 1000,
        endDate: oneMonthFromNow,
        usageLimit: 5000,
        perUserLimit: 2,
        isActive: true
      },
      {
        code: 'TASTY20',
        description: '20% off your entire meal (Min order $25, max discount $15)',
        discountType: 'percentage',
        discountValue: 20,
        minOrderCents: 2500,
        maxDiscountCents: 1500,
        endDate: oneMonthFromNow,
        usageLimit: 1000,
        perUserLimit: 1,
        isActive: true
      },
      {
        code: 'FREESHIP',
        description: '$3 off your delivery and order total',
        discountType: 'fixed',
        discountValue: 300,
        minOrderCents: 1500,
        maxDiscountCents: 300,
        endDate: oneMonthFromNow,
        usageLimit: 2000,
        perUserLimit: 3,
        isActive: true
      }
    ]);

    // 5. Initial Sample Active Orders for Demonstration
    console.log('📦 Creating initial live demo orders...');
    const demoOrder = await Order.create({
      orderNumber: 'QB-20261017-DEMO',
      customer: customer._id,
      restaurant: burgerRest._id,
      deliveryPartner: driverAlex._id,
      items: [
        {
          name: 'The Classic Double Smash',
          basePriceCents: 1299,
          quantity: 2,
          selectedOptions: [
            { groupName: 'Patty Size', optionName: 'Double Patty (Standard)', priceDeltaCents: 0 },
            { groupName: 'Add-Ons', optionName: 'Crisp Applewood Bacon', priceDeltaCents: 225 }
          ],
          itemTotalCents: 3048,
          specialInstructions: 'Well done onions please'
        },
        {
          name: 'Cajun Seasoned Waffle Fries',
          basePriceCents: 549,
          quantity: 1,
          selectedOptions: [],
          itemTotalCents: 549
        }
      ],
      deliveryAddress: {
        street: customerHome.street,
        apartment: customerHome.apartment,
        city: customerHome.city,
        state: customerHome.state,
        zipCode: customerHome.zipCode,
        coordinates: customerHome.location.coordinates,
        deliveryInstructions: customerHome.deliveryInstructions
      },
      pricingSnapshot: {
        subtotalCents: 3597,
        discountCents: 540,
        deliveryFeeCents: 199,
        serviceFeeCents: 180,
        taxCents: 271,
        tipCents: 300,
        totalCents: 4007,
        promoCodeApplied: 'WELCOME15'
      },
      status: 'on_the_way',
      prepTimeMinutes: 20,
      estimatedDeliveryAt: new Date(Date.now() + 12 * 60000),
      assignedAt: new Date(Date.now() - 15 * 60000),
      pickedUpAt: new Date(Date.now() - 5 * 60000),
      payment: {
        method: 'card',
        provider: 'stripe_mock',
        transactionId: 'tx_demo_001',
        status: 'paid',
        paidAt: new Date(Date.now() - 25 * 60000),
        idempotencyKey: 'idemp_demo_001'
      },
      stateHistory: [
        { fromState: 'pending_payment', toState: 'placed', actorId: customer._id, actorRole: 'customer', timestamp: new Date(Date.now() - 25 * 60000) },
        { fromState: 'placed', toState: 'accepted', actorId: burgerOwner._id, actorRole: 'restaurant_owner', timestamp: new Date(Date.now() - 22 * 60000) },
        { fromState: 'accepted', toState: 'preparing', actorId: burgerOwner._id, actorRole: 'restaurant_owner', timestamp: new Date(Date.now() - 20 * 60000) },
        { fromState: 'preparing', toState: 'ready_for_pickup', actorId: burgerOwner._id, actorRole: 'restaurant_owner', timestamp: new Date(Date.now() - 16 * 60000) },
        { fromState: 'ready_for_pickup', toState: 'delivery_assigned', actorId: driverAlex._id, actorRole: 'delivery_partner', timestamp: new Date(Date.now() - 15 * 60000) },
        { fromState: 'delivery_assigned', toState: 'picked_up', actorId: driverAlex._id, actorRole: 'delivery_partner', timestamp: new Date(Date.now() - 5 * 60000) },
        { fromState: 'picked_up', toState: 'on_the_way', actorId: driverAlex._id, actorRole: 'delivery_partner', timestamp: new Date(Date.now() - 4 * 60000) }
      ]
    });

    driverAlex.deliveryPartnerProfile.currentOrderId = demoOrder._id;
    await driverAlex.save();

    console.log('✅ QuickBite Seed Completed Successfully!');
    console.log('\n================ DEMO ACCOUNTS ================');
    console.log('Customer:          customer@quickbite.com       / Password123!');
    console.log('Burger Owner:      owner.burger@quickbite.com   / Password123!');
    console.log('Pizza Owner:       owner.pizza@quickbite.com    / Password123!');
    console.log('Sushi Owner:       owner.sushi@quickbite.com    / Password123!');
    console.log('Delivery Driver:   driver.alex@quickbite.com    / Password123!');
    console.log('Platform Admin:    admin@quickbite.com          / Password123!');
    console.log('===============================================\n');

    return {
      customer,
      burgerOwner,
      driverAlex,
      admin,
      burgerRest,
      demoOrder
    };
  } catch (err) {
    console.error('❌ Seeding error:', err);
    throw err;
  }
};

// If run directly: node src/seed/seed.js
if (process.argv[1]?.endsWith('seed.js')) {
  import('../config/db.js').then(async ({ connectDB, disconnectDB }) => {
    await connectDB();
    await seedDatabase();
    await disconnectDB();
    process.exit(0);
  });
}
