import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { startTestDb, stopTestDb } from './testDb.js';
import { createApp } from '../src/app.js';
import { Restaurant } from '../src/models/Restaurant.js';

let app;

beforeAll(async () => {
  await startTestDb();
  app = createApp();
});

afterAll(async () => {
  await stopTestDb();
});

describe('QuickBite End-to-End Vertical Slice Workflow', () => {
  it('executes full customer, kitchen, courier, and review lifecycle', async () => {
    // 1. Customer registers
    const customerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'EndToEnd Customer',
        email: `e2e_cust_${Date.now()}@test.com`,
        password: 'Password123!',
        phone: '+1 555-111-2222',
        role: 'customer'
      });
    expect(customerRes.status).toBe(201);
    const customerToken = customerRes.body.token;
    const customerId = customerRes.body.user.id;

    // 2. Customer adds delivery address
    const addressRes = await request(app)
      .post('/api/v1/addresses')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        title: 'Home',
        street: '720 Broadway',
        apartment: 'Suite 5',
        city: 'New York',
        state: 'NY',
        zipCode: '10003',
        deliveryInstructions: 'Leave with concierge',
        isDefault: true
      });
    expect(addressRes.status).toBe(201);
    const addressId = addressRes.body.address._id;

    // 3. Restaurant Owner registers
    const ownerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Chef Luigi',
        email: `luigi_${Date.now()}@test.com`,
        password: 'Password123!',
        role: 'restaurant_owner'
      });
    expect(ownerRes.status).toBe(201);
    const ownerToken = ownerRes.body.token;

    // 4. Restaurant Owner creates restaurant
    const restRes = await request(app)
      .post('/api/v1/restaurants')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Luigi Trattoria',
        slug: `luigi-trattoria-${Date.now()}`,
        description: 'Fresh homemade pasta & wood fired pizza',
        cuisines: ['Italian', 'Pasta'],
        deliveryFeeCents: 249,
        minOrderCents: 1500,
        prepTimeEstimateMinutes: 25
      });
    expect(restRes.status).toBe(201);
    const restaurantId = restRes.body.restaurant._id;

    // 5. Owner creates Category and Menu Item with Customization
    const catRes = await request(app)
      .post(`/api/v1/restaurants/${restaurantId}/categories`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Fresh Pasta' });
    expect(catRes.status).toBe(201);
    const categoryId = catRes.body.category._id;

    const itemRes = await request(app)
      .post(`/api/v1/restaurants/${restaurantId}/items`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        category: categoryId,
        name: 'Truffle Tagliatelle',
        basePriceCents: 1800,
        customizationGroups: [
          {
            name: 'Pasta Type',
            required: true,
            minSelections: 1,
            maxSelections: 1,
            options: [
              { name: 'Fresh Tagliatelle', priceDeltaCents: 0, isDefault: true },
              { name: 'Gluten-Free Penne', priceDeltaCents: 200 }
            ]
          },
          {
            name: 'Extra Cheese',
            required: false,
            minSelections: 0,
            maxSelections: 1,
            options: [
              { name: 'Aged Parmigiano Reggiano', priceDeltaCents: 150 }
            ]
          }
        ]
      });
    expect(itemRes.status).toBe(201);
    const menuItemId = itemRes.body.item._id;

    // 6. Delivery Partner registers
    const driverRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Speedy Dave',
        email: `driver_${Date.now()}@test.com`,
        password: 'Password123!',
        role: 'delivery_partner'
      });
    expect(driverRes.status).toBe(201);
    const driverToken = driverRes.body.token;

    // 7. Customer discovers restaurant
    const discoverRes = await request(app).get(`/api/v1/restaurants/${restaurantId}`);
    expect(discoverRes.status).toBe(200);
    expect(discoverRes.body.restaurant.name).toBe('Luigi Trattoria');
    expect(discoverRes.body.menu.length).toBeGreaterThan(0);

    // 8. Customer adds customized item to cart
    const addCartRes = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        menuItemId,
        quantity: 1,
        selectedOptions: [
          { groupName: 'Pasta Type', optionName: 'Fresh Tagliatelle', priceDeltaCents: 0 },
          { groupName: 'Extra Cheese', optionName: 'Aged Parmigiano Reggiano', priceDeltaCents: 150 }
        ],
        specialInstructions: 'Al dente please'
      });
    expect(addCartRes.status).toBe(200);
    // Base 1800 + cheese 150 = 1950 cents ($19.50)
    expect(addCartRes.body.pricing.subtotalCents).toBe(1950);

    // 9. Customer Checkouts
    const checkoutRes = await request(app)
      .post('/api/v1/orders/checkout')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        addressId,
        paymentMethod: 'card',
        tipCents: 300,
        idempotencyKey: `e2e_idemp_${Date.now()}`
      });
    expect(checkoutRes.status).toBe(201);
    const order = checkoutRes.body.order;
    expect(order.status).toBe('placed');
    expect(order.pricingSnapshot.subtotalCents).toBe(1950);
    expect(order.pricingSnapshot.tipCents).toBe(300);

    // 10. Kitchen accepts order
    const acceptRes = await request(app)
      .put(`/api/v1/orders/${order._id}/accept`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ prepTimeMinutes: 20 });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.order.status).toBe('accepted');

    // 11. Kitchen marks preparing then ready
    const prepRes = await request(app)
      .put(`/api/v1/orders/${order._id}/preparing`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(prepRes.status).toBe(200);
    expect(prepRes.body.order.status).toBe('preparing');

    const readyRes = await request(app)
      .put(`/api/v1/orders/${order._id}/ready`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(readyRes.status).toBe(200);
    expect(readyRes.body.order.status).toBe('ready_for_pickup');

    // 12. Delivery Partner views offers & accepts job
    const offersRes = await request(app)
      .get('/api/v1/orders/delivery/offers')
      .set('Authorization', `Bearer ${driverToken}`);
    expect(offersRes.status).toBe(200);
    expect(offersRes.body.offers.some(o => o._id === order._id)).toBe(true);

    const claimRes = await request(app)
      .put(`/api/v1/orders/delivery/${order._id}/accept`)
      .set('Authorization', `Bearer ${driverToken}`);
    expect(claimRes.status).toBe(200);
    expect(claimRes.body.order.status).toBe('delivery_assigned');

    // 13. Delivery Partner picks up & completes delivery
    const pickupRes = await request(app)
      .put(`/api/v1/orders/delivery/${order._id}/pickup`)
      .set('Authorization', `Bearer ${driverToken}`);
    expect(pickupRes.status).toBe(200);
    expect(pickupRes.body.order.status).toBe('picked_up');

    const enrouteRes = await request(app)
      .put(`/api/v1/orders/delivery/${order._id}/en-route`)
      .set('Authorization', `Bearer ${driverToken}`);
    expect(enrouteRes.status).toBe(200);
    expect(enrouteRes.body.order.status).toBe('on_the_way');

    const deliverRes = await request(app)
      .put(`/api/v1/orders/delivery/${order._id}/deliver`)
      .set('Authorization', `Bearer ${driverToken}`);
    expect(deliverRes.status).toBe(200);
    expect(deliverRes.body.order.status).toBe('delivered');

    // 14. Customer submits 5-star review
    const reviewRes = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        orderId: order._id,
        rating: 5,
        comment: 'Outstanding truffle tagliatelle, arrived piping hot!'
      });
    expect(reviewRes.status).toBe(201);
    expect(reviewRes.body.review.rating).toBe(5);

    // 15. Verify restaurant rating aggregate updated
    const updatedRest = await Restaurant.findById(restaurantId);
    expect(updatedRest.ratingAverage).toBe(5.0);
    expect(updatedRest.ratingCount).toBe(1);
  });
});
