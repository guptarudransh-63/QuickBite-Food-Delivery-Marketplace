import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startTestDb, stopTestDb } from './testDb.js';
import { transitionOrderState, canTransition } from '../src/services/orderStateMachine.js';
import { calculateEligibleRefund } from '../src/services/refundService.js';
import { Order } from '../src/models/Order.js';
import { User } from '../src/models/User.js';
import { Restaurant } from '../src/models/Restaurant.js';

let customer;
let restaurantOwner;
let driver;
let testRestaurant;

beforeAll(async () => {
  await startTestDb();

  customer = await User.create({
    name: 'Test Customer',
    email: `cust_${Date.now()}@test.com`,
    password: 'Password123!',
    roles: ['customer']
  });

  restaurantOwner = await User.create({
    name: 'Test Owner',
    email: `owner_${Date.now()}@test.com`,
    password: 'Password123!',
    roles: ['restaurant_owner']
  });

  driver = await User.create({
    name: 'Test Driver',
    email: `driver_${Date.now()}@test.com`,
    password: 'Password123!',
    roles: ['delivery_partner']
  });

  testRestaurant = await Restaurant.create({
    name: 'State Test Bistro',
    slug: `state-test-bistro-${Date.now()}`,
    owner: restaurantOwner._id,
    cuisines: ['French'],
    address: { street: '100 Main', city: 'NY', state: 'NY', zipCode: '10001' }
  });
});

afterAll(async () => {
  await stopTestDb();
});

describe('Order State Machine & Lifecycle', () => {
  it('validates transition permissions accurately', () => {
    // Customer cannot accept order
    expect(canTransition('placed', 'accepted', 'customer')).toBe(false);

    // Restaurant owner can accept order
    expect(canTransition('placed', 'accepted', 'restaurant_owner')).toBe(true);

    // Customer cannot mark as delivered
    expect(canTransition('on_the_way', 'delivered', 'customer')).toBe(false);

    // Driver can mark as delivered
    expect(canTransition('on_the_way', 'delivered', 'delivery_partner')).toBe(true);
  });

  it('progresses through valid order lifecycle and logs state history', async () => {
    const order = await Order.create({
      orderNumber: `QB-TEST-${Date.now()}`,
      customer: customer._id,
      restaurant: testRestaurant._id,
      status: 'placed',
      deliveryAddress: { street: '123 Main', city: 'NY', state: 'NY', zipCode: '10001', coordinates: [-73.98, 40.74] },
      pricingSnapshot: {
        subtotalCents: 2000,
        deliveryFeeCents: 299,
        serviceFeeCents: 150,
        taxCents: 178,
        tipCents: 200,
        totalCents: 2827
      }
    });

    // 1. Restaurant accepts
    const accepted = await transitionOrderState({
      orderId: order._id,
      toState: 'accepted',
      actorId: restaurantOwner._id,
      actorRole: 'restaurant_owner',
      reason: 'Accepted order'
    });
    expect(accepted.status).toBe('accepted');
    expect(accepted.stateHistory.length).toBe(1);

    // 2. Restaurant starts preparing
    const preparing = await transitionOrderState({
      orderId: order._id,
      toState: 'preparing',
      actorId: restaurantOwner._id,
      actorRole: 'restaurant_owner'
    });
    expect(preparing.status).toBe('preparing');

    // 3. Restaurant marks ready for pickup
    const ready = await transitionOrderState({
      orderId: order._id,
      toState: 'ready_for_pickup',
      actorId: restaurantOwner._id,
      actorRole: 'restaurant_owner'
    });
    expect(ready.status).toBe('ready_for_pickup');

    // 4. Driver picks up
    const pickedUp = await transitionOrderState({
      orderId: order._id,
      toState: 'picked_up',
      actorId: driver._id,
      actorRole: 'delivery_partner'
    });
    expect(pickedUp.status).toBe('picked_up');
    expect(pickedUp.pickedUpAt).toBeDefined();

    // 5. Driver delivers
    const delivered = await transitionOrderState({
      orderId: order._id,
      toState: 'delivered',
      actorId: driver._id,
      actorRole: 'delivery_partner'
    });
    expect(delivered.status).toBe('delivered');
    expect(delivered.deliveredAt).toBeDefined();

    // 6. Terminal state: delivered order cannot be transitioned back to preparing
    await expect(transitionOrderState({
      orderId: order._id,
      toState: 'preparing',
      actorId: restaurantOwner._id,
      actorRole: 'restaurant_owner'
    })).rejects.toThrow(/terminal state/i);
  });

  it('correctly calculates state-dependent refund policy', async () => {
    const unacceptedOrder = {
      status: 'placed',
      pricingSnapshot: { totalCents: 3000, subtotalCents: 2500, deliveryFeeCents: 300, tipCents: 200 }
    };
    const refundPlaced = calculateEligibleRefund(unacceptedOrder);
    expect(refundPlaced.eligible).toBe(true);
    expect(refundPlaced.amountCents).toBe(3000); // 100% full refund

    const onTheWayOrder = {
      status: 'on_the_way',
      pricingSnapshot: { totalCents: 3000 }
    };
    const refundOnTheWay = calculateEligibleRefund(onTheWayOrder);
    expect(refundOnTheWay.eligible).toBe(false);
    expect(refundOnTheWay.amountCents).toBe(0);
  });
});
