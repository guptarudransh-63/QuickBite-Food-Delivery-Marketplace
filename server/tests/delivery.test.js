import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startTestDb, stopTestDb } from './testDb.js';
import { assignOrderToPartner } from '../src/services/deliveryAssignmentService.js';
import { Order } from '../src/models/Order.js';
import { User } from '../src/models/User.js';
import { Restaurant } from '../src/models/Restaurant.js';

let driver1;
let driver2;
let restaurant;
let customer;

beforeAll(async () => {
  await startTestDb();

  customer = await User.create({
    name: 'Customer Delivery Test',
    email: `cdeliv_${Date.now()}@test.com`,
    password: 'Password123!',
    roles: ['customer']
  });

  driver1 = await User.create({
    name: 'Driver One',
    email: `d1_${Date.now()}@test.com`,
    password: 'Password123!',
    roles: ['delivery_partner'],
    deliveryPartnerProfile: { isOnline: true }
  });

  driver2 = await User.create({
    name: 'Driver Two',
    email: `d2_${Date.now()}@test.com`,
    password: 'Password123!',
    roles: ['delivery_partner'],
    deliveryPartnerProfile: { isOnline: true }
  });

  restaurant = await Restaurant.create({
    name: 'Fast Dispatch Cafe',
    slug: `fast-dispatch-${Date.now()}`,
    owner: customer._id,
    cuisines: ['Cafe'],
    address: { street: '500 Park Ave', city: 'NY', state: 'NY', zipCode: '10022' }
  });
});

afterAll(async () => {
  await stopTestDb();
});

describe('Delivery Assignment Engine & Atomic Lock', () => {
  it('prevents two drivers from claiming the same order concurrently', async () => {
    const order = await Order.create({
      orderNumber: `QB-DELIV-${Date.now()}`,
      customer: customer._id,
      restaurant: restaurant._id,
      status: 'ready_for_pickup',
      deliveryAddress: { street: '100 5th Ave', city: 'NY', state: 'NY', zipCode: '10011', coordinates: [-73.99, 40.74] },
      pricingSnapshot: {
        subtotalCents: 1500,
        deliveryFeeCents: 299,
        serviceFeeCents: 150,
        taxCents: 133,
        tipCents: 300,
        totalCents: 2382
      }
    });

    // Run two assignment attempts concurrently
    const results = await Promise.allSettled([
      assignOrderToPartner({ orderId: order._id, partnerId: driver1._id }),
      assignOrderToPartner({ orderId: order._id, partnerId: driver2._id })
    ]);

    const fulfilled = results.filter(r => r.status === 'fulfilled');
    const rejected = results.filter(r => r.status === 'rejected');

    // Exactly one must succeed, and one must be rejected
    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);

    // Verify database state has one assigned driver
    const finalOrder = await Order.findById(order._id);
    expect(finalOrder.deliveryPartner).toBeDefined();
    expect(finalOrder.status).toBe('delivery_assigned');
  });
});
