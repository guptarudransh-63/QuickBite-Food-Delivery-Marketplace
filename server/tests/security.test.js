import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { startTestDb, stopTestDb } from './testDb.js';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Restaurant } from '../src/models/Restaurant.js';
import { Order } from '../src/models/Order.js';
import { generateToken } from '../src/middleware/auth.js';

let app;
let customerA;
let customerB;
let restaurantOwner;
let tokenA;
let tokenB;
let orderB;

beforeAll(async () => {
  await startTestDb();
  app = createApp();

  customerA = await User.create({
    name: 'Customer A',
    email: `a_${Date.now()}@test.com`,
    password: 'Password123!',
    roles: ['customer']
  });
  tokenA = generateToken(customerA);

  customerB = await User.create({
    name: 'Customer B',
    email: `b_${Date.now()}@test.com`,
    password: 'Password123!',
    roles: ['customer']
  });
  tokenB = generateToken(customerB);

  restaurantOwner = await User.create({
    name: 'Owner',
    email: `owner_${Date.now()}@sec.com`,
    password: 'Password123!',
    roles: ['restaurant_owner']
  });

  const rest = await Restaurant.create({
    name: 'Secure Bistro',
    slug: `secure-bistro-${Date.now()}`,
    owner: restaurantOwner._id,
    address: { street: '1 St', city: 'NY', state: 'NY', zipCode: '10001' }
  });

  orderB = await Order.create({
    orderNumber: `QB-SEC-${Date.now()}`,
    customer: customerB._id,
    restaurant: rest._id,
    deliveryAddress: { street: '1 St', city: 'NY', state: 'NY', zipCode: '10001', coordinates: [-73.98, 40.74] },
    pricingSnapshot: { subtotalCents: 1000, deliveryFeeCents: 200, serviceFeeCents: 150, taxCents: 89, totalCents: 1439 }
  });
});

afterAll(async () => {
  await stopTestDb();
});

describe('Security & Authorization Guardrails', () => {
  it('rejects unauthenticated requests to protected endpoints with 401', async () => {
    const res = await request(app).get('/api/v1/orders/my');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('prevents IDOR: Customer A cannot view Customer B’s order', async () => {
    const res = await request(app)
      .get(`/api/v1/orders/${orderB._id}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('allows Customer B to view their own order', async () => {
    const res = await request(app)
      .get(`/api/v1/orders/${orderB._id}`)
      .set('Authorization', `Bearer ${tokenB}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.order.orderNumber).toBe(orderB.orderNumber);
  });

  it('prevents customer from performing restaurant operations', async () => {
    const res = await request(app)
      .put(`/api/v1/orders/${orderB._id}/accept`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });
});
