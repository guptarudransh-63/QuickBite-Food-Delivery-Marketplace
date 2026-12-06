import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startTestDb, stopTestDb } from './testDb.js';
import { calculateCartPricing } from '../src/services/pricingService.js';
import { Restaurant } from '../src/models/Restaurant.js';
import { MenuItem } from '../src/models/MenuItem.js';
import { MenuCategory } from '../src/models/MenuCategory.js';
import { Promotion } from '../src/models/Promotion.js';
import { User } from '../src/models/User.js';

let testRestaurant;
let testCategory;
let testItem;
let testUser;

beforeAll(async () => {
  await startTestDb();

  testUser = await User.create({
    name: 'Pricing Test User',
    email: `pricing_${Date.now()}@test.com`,
    password: 'Password123!',
    roles: ['customer']
  });

  testRestaurant = await Restaurant.create({
    name: 'Test Grill',
    slug: `test-grill-${Date.now()}`,
    owner: testUser._id,
    cuisines: ['Burgers'],
    address: { street: '123 Test St', city: 'NY', state: 'NY', zipCode: '10001' },
    deliveryFeeCents: 299,
    minOrderCents: 1000,
    prepTimeEstimateMinutes: 20
  });

  testCategory = await MenuCategory.create({
    restaurant: testRestaurant._id,
    name: 'Entrees'
  });

  testItem = await MenuItem.create({
    restaurant: testRestaurant._id,
    category: testCategory._id,
    name: 'Gourmet Burger',
    basePriceCents: 1200, // $12.00
    isAvailable: true,
    customizationGroups: [
      {
        name: 'Cheese',
        required: true,
        minSelections: 1,
        maxSelections: 1,
        options: [
          { name: 'Cheddar', priceDeltaCents: 100, isDefault: true },
          { name: 'Swiss', priceDeltaCents: 150, isDefault: false }
        ]
      },
      {
        name: 'Extras',
        required: false,
        minSelections: 0,
        maxSelections: 2,
        options: [
          { name: 'Bacon', priceDeltaCents: 200, isDefault: false }
        ]
      }
    ]
  });

  await Promotion.create({
    code: 'SAVE10',
    discountType: 'percentage',
    discountValue: 10,
    minOrderCents: 1000,
    endDate: new Date(Date.now() + 86400000),
    isActive: true
  });
});

afterAll(async () => {
  await stopTestDb();
});

describe('Authoritative Pricing Engine', () => {
  it('correctly calculates base item subtotal, tax, fees, and tip in integer cents', async () => {
    const items = [
      {
        menuItem: testItem._id,
        quantity: 1,
        selectedOptions: [
          { groupName: 'Cheese', optionName: 'Cheddar', priceDeltaCents: 100 }
        ]
      }
    ];

    const result = await calculateCartPricing({
      items,
      restaurantId: testRestaurant._id,
      tipCents: 200
    });

    // Base $12.00 + $1.00 Cheddar = $13.00 (1300 cents)
    expect(result.subtotalCents).toBe(1300);
    expect(result.deliveryFeeCents).toBe(299);
    // Service fee: max(150, 5% of 1300 = 65) = 150
    expect(result.serviceFeeCents).toBe(150);
    // Tax: 8.875% of 1300 = 115 cents
    expect(result.taxCents).toBe(115);
    expect(result.tipCents).toBe(200);
    // Total: 1300 + 299 + 150 + 115 + 200 = 2064 cents ($20.64)
    expect(result.totalCents).toBe(2064);
  });

  it('enforces required customization groups and throws on missing required selection', async () => {
    const items = [
      {
        menuItem: testItem._id,
        quantity: 1,
        selectedOptions: [] // Missing required cheese
      }
    ];

    await expect(calculateCartPricing({
      items,
      restaurantId: testRestaurant._id
    })).rejects.toThrow(/is required/i);
  });

  it('correctly applies percentage promo discount', async () => {
    const items = [
      {
        menuItem: testItem._id,
        quantity: 2,
        selectedOptions: [
          { groupName: 'Cheese', optionName: 'Cheddar', priceDeltaCents: 100 }
        ]
      }
    ];

    const result = await calculateCartPricing({
      items,
      restaurantId: testRestaurant._id,
      promoCode: 'SAVE10',
      tipCents: 0
    });

    // Subtotal: 2 * (1200 + 100) = 2600 cents
    expect(result.subtotalCents).toBe(2600);
    // 10% discount: 260 cents
    expect(result.discountCents).toBe(260);
    expect(result.promoCodeApplied).toBe('SAVE10');
  });

  it('rejects unavailable (sold out) items', async () => {
    const outOfStockItem = await MenuItem.create({
      restaurant: testRestaurant._id,
      category: testCategory._id,
      name: 'Sold Out Ribs',
      basePriceCents: 2000,
      isAvailable: false
    });

    const items = [{ menuItem: outOfStockItem._id, quantity: 1 }];

    await expect(calculateCartPricing({
      items,
      restaurantId: testRestaurant._id
    })).rejects.toThrow(/sold out/i);
  });
});
