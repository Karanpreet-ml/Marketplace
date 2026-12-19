# Marketlane
Original ecommerce demo for QA and automation testing. No real products, payments, shipments or customer information.

## Features
- Eight products (including one out-of-stock product), product details, search, categories, price sorting.
- Shopping bag with quantity limits, removal, empty state, subtotal, delivery, coupon and checkout calculations.
- Registration, login, logout, authenticated dashboard and isolated order history.
- Server-side password hashing with scrypt; opaque session tokens stored as hashes and HttpOnly/SameSite cookies.
- Lock on the **fourth consecutive failed login attempt**, lasting **15 minutes**. A valid login before lockout resets the counter. Invalid/empty form submissions do not count. Correct credentials cannot bypass a lock. Concurrent login attempts are serialized in the database.
- Demo checkout (no charge). Coupon SAVE10 = 10%, WELCOME15 = 15%; EXPIRED10 is expired.

## Local
Install Node 22.13+ (Node 24 recommended).
```sh
npm ci
npm test
npm run build
npm start
```
Visit http://localhost:3000. Local SQLite data persists in marketlane.sqlite (ignored by Git). Set DB_FILE to a different path for isolated QA runs.

## QA credentials
Register a dedicated, fictional test account at /register, e.g. qa-001@example.test / DemoPass!123. Use a new email for each lockout test, or wait 15 minutes. These are suggested synthetic credentials, not pre-created accounts. Never enter real credentials or addresses into this demo. The first 3 wrong passwords yield HTTP 401, the 4th and subsequent attempts while locked yield HTTP 423. Registration and successful login set an opaque session cookie; password values are not returned.

## Netlify
Connect the GitHub repo as a new project. Build command npm run build, publish directory public, serverless functions netlify/functions. The included @netlify/database package enables managed PostgreSQL on supported credit-based plans. Netlify applies the SQL migration automatically before publishing. Database provisioning may consume account credits. The app uses PostgreSQL row-lock transactions on Netlify and SQLite transactions locally. No API keys or passwords need to be committed. Run the health endpoint /api/health after deployment to confirm database connectivity.

## API
GET /api/health, /api/products, /api/me, /api/orders
POST /api/signup, /api/login, /api/logout, /api/coupon, /api/orders
JSON body for POST (except logout, which accepts an empty body). Orders require an authenticated session. The server recalculates pricing and validates quantities.

## Scope
Demo inventory is a fixed catalog, not a real stock reservation service. Shopping bag is local browser state. Registered accounts and orders are server-side. Product images are illustrative external Unsplash images. A production store would additionally need email ownership verification, password recovery, bot defense, real inventory management, and payment integration.
