# QuickBite — Full-Stack Food Delivery Marketplace

QuickBite is a food delivery marketplace connecting Customers, Restaurants, Delivery Partners, and Platform Administrators. It features real-time Socket.IO status tracking, an authoritative pricing engine, a strict order state machine, atomic delivery job assignment, and interactive Leaflet maps.

---

## 🏗️ Architecture & Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide React, Socket.IO Client, Leaflet Maps, React Router DOM v6.
- **Backend**: Node.js, Express.js (Modular Monolith under `/api/v1`), Mongoose, Socket.IO Server.
- **Database**: MongoDB with 2dsphere geolocation indexing, atomic state transitions, and persistent cart storage.
- **Testing**: Vitest + Supertest with isolated test databases.
- **Security**: HttpOnly cookies with JWT, Bcrypt password hashing, IDOR prevention, role-based middleware (`customer`, `restaurant_owner`, `restaurant_staff`, `delivery_partner`, `admin`).

---

## ⚡ Quick Start & Setup

### Prerequisites
- Node.js >= 18
- MongoDB running locally on `mongodb://127.0.0.1:27017` (e.g. Homebrew `mongod` or Docker)

### 1. Install Dependencies
```bash
# In the root repository
cd server && npm install
cd ../client && npm install
```

### 2. Configure Environment Variables
A default `.env` is already configured in `/server/.env`:
```env
PORT=5001
NODE_ENV=development
CLIENT_URL=http://localhost:5173
JWT_SECRET=quickbite_super_secret_jwt_key_2026_secure
MONGODB_URI=mongodb://127.0.0.1:27017/quickbite
USE_MEMORY_DB=false
```

### 3. Seed Realistic Demo Data
Populates multi-role demo accounts, signature dishes with customization groups, promo codes, and live orders:
```bash
cd server
npm run seed
```

### 4. Run Development Servers
Open two terminal windows:

**Terminal 1 (Backend API & Real-time Sockets)**:
```bash
cd server
npm start
# Server listens at http://localhost:5001
```

**Terminal 2 (Frontend React Client)**:
```bash
cd client
npm run dev
# App opens at http://localhost:5173
```

---

## 👥 Demo User Credentials (1-Click Switcher Available in Navbar!)

The application includes an instant **Demo Switcher** in the top navigation bar to test workflows across roles with one click:

| Role | Email | Password | Notable Features / Managed Entity |
|---|---|---|---|
| **Customer** | `customer@quickbite.com` | `Password123!` | Sarah Jenkins (Pre-configured Manhattan addresses, live tracking) |
| **Burger Kitchen** | `owner.burger@quickbite.com` | `Password123!` | Chef Marcus (Manages *Firehouse Smash Burgers*, 86 item toggles) |
| **Pizza Kitchen** | `owner.pizza@quickbite.com` | `Password123!` | Marco Bellini (*Artisan Crust Pizzeria*, Neapolitan crust options) |
| **Sushi Kitchen** | `owner.sushi@quickbite.com` | `Password123!` | Chef Kenji (*Sakura Blossom Sushi & Ramen*, spicy level options) |
| **Delivery Courier** | `driver.alex@quickbite.com` | `Password123!` | Alex Rivera (Car courier, Online toggle, Step-by-step navigation) |
| **Platform Admin** | `admin@quickbite.com` | `Password123!` | QuickBite Ops (GMV metrics, dispute & discretionary refund tool) |

---

## 🧪 Automated Testing Suite

The repository includes comprehensive tests across the pricing engine, order state transitions, delivery concurrency locks, and security controls:

```bash
cd server
npm test
```

### Test Coverage Highlights:
1. `pricing.test.js`:
   - Item base price + customization delta calculations.
   - Enforces required option selection rules.
   - Validates promo code discount limits and percentages.
   - Sold out (86) item rejection.
2. `orderState.test.js`:
   - Valid state progression (`placed` -> `accepted` -> `preparing` -> `ready_for_pickup` -> `picked_up` -> `delivered`).
   - Prevents invalid or unauthorized transitions (e.g. customers cannot mark orders delivered).
   - Enforces terminal state protections.
   - State-dependent refund calculations (100% full refund before cooking, policy partial refund during prep).
3. `delivery.test.js`:
   - **Atomic Concurrency Lock**: Proves that two drivers competing for the same delivery offer cannot both claim it (`findOneAndUpdate` with atomic condition).
4. `security.test.js`:
   - 401 unauthenticated request guards.
   - **IDOR Prevention**: Customer A cannot inspect or modify Customer B's order.
   - Role boundaries: Customers cannot access restaurant kitchen routes.
5. `e2eWorkflow.test.js`:
   - Full marketplace vertical slice: Register -> Create Menu -> Cart -> Checkout -> Accept -> Pickup -> Deliver -> 5-Star Review & Rating Aggregation.

---

## 🛒 Core Modules & Workflows

### 1. Authoritative Pricing Engine
- All monetary math operates strictly in **integer cents** to avoid IEEE-754 floating-point inaccuracies.
- Client cannot dictate prices or discounts. The server recalculates prices from stored database models upon every cart update and checkout.
- Customization options enforce minimum, maximum, and required selection rules.

### 2. Order State Machine
Explicit state matrix with actor audit logs:
```
[placed] ──> [accepted] ──> [preparing] ──> [ready_for_pickup] ──> [delivery_assigned] ──> [picked_up] ──> [on_the_way] ──> [delivered]
   │             │               │
   └─────────────┴───────────────┴──> [cancelled] ──> [refunded]
```

### 3. Real-Time Tracking & Map
- Real-time order progress via Socket.IO rooms (`order:<orderId>`, `restaurant:<restaurantId>`, `user:<userId>`).
- Embedded Leaflet maps rendering pickup restaurant pin, customer dropoff pin, and courier navigation route.

### 4. Transparent Payment & Refund Handling
- Supports Stripe test mode with verified webhook signature checks.
- Transparent Local Payment Adapter fallback: allows full checkout, authorization, and refund simulations without requiring external API keys.

---

## 📦 API Reference (`/api/v1`)

- `POST /auth/register` & `POST /auth/login`: Issue HttpOnly session cookie.
- `GET /addresses` & `POST /addresses`: Customer address book.
- `GET /restaurants`: Search & filter restaurants by cuisine, rating, delivery fee, and time.
- `GET /restaurants/:id`: Full restaurant profile and categorized menu.
- `POST /cart/items`: Add customizable dish (handles cross-restaurant conflict confirmation).
- `POST /orders/checkout`: Authoritative order checkout with idempotency key deduplication.
- `GET /orders/:id`: Real-time order status, receipt, and delivery tracking.
- `PUT /orders/:id/accept` & `PUT /orders/:id/ready`: Restaurant kitchen pipeline.
- `GET /orders/delivery/offers` & `PUT /orders/delivery/:id/accept`: Delivery courier board with atomic claim lock.
- `POST /reviews`: Verified customer review for delivered orders.
- `GET /admin/dashboard`: Platform GMV, orders, active fleet, and discretionary refund override.
