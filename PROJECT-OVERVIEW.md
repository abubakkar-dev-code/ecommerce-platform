# Nexora e-commerce platform

## Project overview

Nexora consists of a customer storefront, an administration panel, and a shared REST API. Customers browse the catalog and place orders through the storefront. Staff manage catalog data, stock, and order fulfillment through the admin panel. The backend applies pricing and inventory rules and stores application data in MongoDB.

## Technology stack

| Area | Technologies |
| --- | --- |
| Both web apps | React, TypeScript, Vite, Tailwind CSS, React Router, and ESLint |
| Storefront | Redux Toolkit for state management and Axios for API calls |
| Admin panel | Fetch for API calls and Recharts for dashboard charts |
| Backend | Node.js, Express, TypeScript, MongoDB with Mongoose, and Zod for validation |
| Integrations | Razorpay for test checkout, Cloudinary for image storage, Sharp for image processing, Passport for Google OAuth, and Nodemailer for SMTP email |
| Backend tests | Node.js test runner, with MongoDB-backed integration tests for catalog, images, and inventory |

## Folder structure

```text
ecommerce-platform/
├── frontend/              Customer storefront
│   ├── public/            Static assets
│   └── src/               Pages, routes, layouts, UI, Redux, and API services
├── admin_panel/           Administration app
│   ├── public/            Static assets
│   └── src/               Admin pages, routes, layouts, session, and API client
├── backend/               REST API
│   ├── src/
│   │   ├── app.ts         Express middleware and route registration
│   │   ├── server.ts      Database connection, HTTP listener, and scheduled jobs
│   │   ├── config/        Environment and integration configuration
│   │   ├── controllers/   HTTP request handlers
│   │   ├── dto/           Data transfer objects
│   │   ├── middleware/    Authentication, authorization, uploads, and errors
│   │   ├── models/        Mongoose schemas and models
│   │   ├── services/      Pricing, inventory, sessions, and other business logic
│   │   ├── utils/routes/  Feature routers mounted by app.ts
│   │   └── validation/    Request schemas and validation helpers
│   └── tests/             Backend smoke, security, and integration tests
└── PROJECT-OVERVIEW.md
```

Each app has its own `package.json`, `package-lock.json`, and `.env.example`. Both web apps keep shared UI components in `src/componenets/`, as spelled in the repository.

## Main features

- **Storefront** — Browse, search, and filter products, view variants and images, and manage a cart and wishlist. Checkout supports cart purchases and Buy Now, saved addresses, cash on delivery, and optional Razorpay test payments. Customers can view order history and cancel eligible orders.
- **Customer accounts** — Email and password registration, email verification, password recovery, optional Google sign-in, profile management, and browser session management.
- **Administration** — Dashboard metrics, management of categories, brands, products, variants, and product images, stock adjustments, and order fulfillment updates.
- **Order processing** — Server-side pricing, transactional stock reservations, payment verification and webhook processing, and optional order confirmation emails.

## API architecture

The web apps call the Express API under `/api`. [`backend/src/app.ts`](backend/src/app.ts) applies credentialed CORS, Helmet, body and cookie parsing, and origin checks for requests that use cookie authentication and can change state. Routers attach authentication and role checks to protected endpoints. Browser clients use HTTP-only session cookies, and the authentication middleware also accepts bearer JWTs. Controllers validate inputs and work with services and Mongoose models.

| Area | Routes |
| --- | --- |
| Health checks | `GET /api/health` for liveness and `GET /api/ready` for MongoDB connection readiness |
| Accounts | `/api/users` |
| Catalog and stock | `/api/categories`, `/api/brands`, `/api/products`, `/api/varients`, `/api/inventories`, `/api/product-images` |
| Shopping and orders | `/api/cart`, `/api/wishList`, `/api/address`, `/api/orders` |
| Administration | `/api/admin/dashboard`, `/api/admin/inventory`, `/api/admin/orders` |
| Payments | `/api/payment`, including `POST /api/payment/webhook` |

The webhook reads the raw request body so the controller can verify the Razorpay signature before parsing JSON. Most API responses use a `success`, `message`, and `data` envelope with pagination where applicable. Unmatched requests and errors passed to the central handler return JSON with `success: false` and a message.

## Authentication, payments, and deployment

### Authentication flow

1. Both web apps sign in through `POST /api/users/login` with `X-Auth-Mode: cookie`. After checking the password and account status, the API creates a MongoDB session and sets HTTP-only `access_token` and `refresh_token` cookies. Login without cookie mode returns a bearer JWT. The optional Google sign-in checks OAuth state and requires a Google-verified email before creating a browser session and redirecting to the storefront. [User controller](backend/src/controllers/user.controller.ts) · [User routes](backend/src/utils/routes/user.routes.ts) · [Google strategy](backend/src/config/passport.ts)
2. Both apps use `GET /api/users/profile` to load the signed-in user. On eligible `401` responses, their API clients can call `POST /api/users/refresh` and retry the request. Refresh rotates the stored refresh-token hash and issues new cookies. The API checks that the user is active and that any session referenced by the access token remains valid. [Storefront API client](frontend/src/api/api.ts) · [Admin API client](admin_panel/src/adminApi.ts) · [Session service](backend/src/services/session.service.ts) · [Authentication middleware](backend/src/middleware/auth.middleware.ts)
3. Logout revokes the current browser session and clears its cookies. Users can also revoke individual sessions or sign out across all browser sessions. The admin panel requires the `admin` role, which the backend checks on admin endpoints. [User controller](backend/src/controllers/user.controller.ts) · [Admin session](admin_panel/src/AdminSession.tsx) · [Role middleware](backend/src/middleware/authorize.middleware.ts)

### Payment lifecycle

1. The storefront submits `POST /api/orders` with an `Idempotency-Key` for cart or Buy Now checkout. The API calculates the total from server-side data and reserves stock in a MongoDB transaction. [Storefront checkout](frontend/src/pages/checkout/TestPayment.tsx) · [Order controller](backend/src/controllers/order.controller.ts)
2. For **cash on delivery**, order creation commits the stock and confirms the order with payment still pending. An administrator can record receipt of cash when marking the order delivered, which also marks the payment paid. [Order controller](backend/src/controllers/order.controller.ts) · [Admin order controller](backend/src/controllers/adminOrder.controller.ts)
3. For **Razorpay test checkout**, `POST /api/payment` creates or reuses a provider order for an eligible pending order with an active reservation. The browser opens Razorpay Checkout and sends the result to `POST /api/payment/verify`. The API checks the signature and fetches the payment from Razorpay to verify capture. Signed `payment.captured` webhooks can also confirm payment, and webhook events are deduplicated by event ID. The confirmation transaction checks the amount and currency, marks the payment paid, and commits reserved stock. If the reservation can no longer be confirmed, the order enters `payment_review`. Failed-payment webhooks record the event while the reservation remains subject to normal expiry. [Payment controller](backend/src/controllers/payment.controller.ts) · [Inventory service](backend/src/services/inventory.service.ts)

### Deployment architecture

- **Web apps.** The storefront and admin panel build independently with Vite and use build-time `VITE_API_URL` to reach the API. The storefront includes a Vercel rewrite to `index.html` for client-side routes. The repository leaves the admin hosting provider unspecified. [Storefront build script](frontend/package.json) · [Vercel configuration](frontend/vercel.json) · [Admin build script](admin_panel/package.json)
- **API and data.** The backend builds with `npm run build` and runs as a long-lived Node.js process with `npm start`. It connects to a MongoDB replica set or sharded deployment before accepting requests and runs reservation expiry, image cleanup, and order notification jobs in the same process. The repository leaves the API hosting provider unspecified. [Backend scripts](backend/package.json) · [Server startup](backend/src/server.ts) · [Database configuration](backend/src/config/database.ts)
- **Browser sessions in production.** Set `CLIENT_ORIGINS` to the deployed web app origins. The API sets `Secure` and `SameSite=Lax` on production session cookies, so the web apps and API need HTTPS and a same-site deployment for credentialed browser API calls, such as subdomains of the same site. [Cookie configuration](backend/src/config/browser-auth.ts) · [CORS configuration](backend/src/app.ts)

## Run locally

### 1. Prepare Node.js and MongoDB

Use Node.js 24 or newer with npm. The backend requires a MongoDB replica set or sharded deployment because it uses transactions. A single-node replica set works for local development. If you already have a development replica set, use its connection URI and skip the commands below. [Database startup check](backend/src/config/database.ts)

For a new local MongoDB instance, install `mongod` and `mongosh`. Start MongoDB in one PowerShell terminal with a dedicated data directory and loopback-only binding.

```powershell
$mongoData = Join-Path $env:LOCALAPPDATA 'NexoraDevMongo'
New-Item -ItemType Directory -Force -Path $mongoData | Out-Null
mongod --dbpath $mongoData --bind_ip 127.0.0.1 --port 27018 --replSet nexora-dev
```

Initialize the replica set once from a second terminal.

```powershell
mongosh --host 127.0.0.1 --port 27018 --eval "rs.initiate({_id:'nexora-dev',members:[{_id:0,host:'127.0.0.1:27018'}]})"
```

### 2. Configure the three apps

In each app directory, use its `.env.example` as a template for an app-local `.env`. If a `.env` already exists, review it locally and retain any settings you still need. Keep credentials in the backend environment. Vite exposes `VITE_` settings to the browser.

- **Backend** — Set `MONGODB_URI` to your development database. For the local replica set above, use `mongodb://127.0.0.1:27018/nexora_dev?replicaSet=nexora-dev`. Use `NODE_ENV=development`, `PORT=5000`, `STOREFRONT_URL=http://localhost:5173`, and `CLIENT_ORIGINS=http://localhost:5173,http://localhost:5174`. Set a local `JWT_SECRET` and `JWT_EXPIRES_IN`, and fill in the required Google OAuth, SMTP, Cloudinary, and Razorpay settings using development or test configuration. The backend checks for these variables at startup. If testing Google sign-in, register `http://localhost:5000/api/users/google/callback` as the callback and set `CLIENT_CALLBACK_URI` to match. [Backend environment template](backend/.env.example) · [Startup validation](backend/src/config/env.ts)
- **Storefront and admin panel** — Set `VITE_API_URL=http://localhost:5000/api` in both apps. For cash-on-delivery testing without Razorpay checkout, set `VITE_RAZORPAY_TEST_CHECKOUT=false` in the storefront and `RAZORPAY_TEST_CHECKOUT=false` in the backend. For Razorpay testing, enable both flags and use test credentials. Set `VITE_GOOGLE_OAUTH_ENABLED=true` in the storefront when testing Google sign-in. [Storefront environment template](frontend/.env.example) · [Admin environment template](admin_panel/.env.example)

### 3. Install dependencies and start the apps

Run each block in a separate terminal, starting from the repository root. The explicit Vite ports match the backend's local CORS configuration.

**Backend**

```sh
cd backend
npm ci
npm run dev
```

**Storefront**

```sh
cd frontend
npm ci
npm run dev -- --port 5173 --strictPort
```

**Admin panel**

```sh
cd admin_panel
npm ci
npm run dev -- --port 5174 --strictPort
```

Open the [storefront](http://localhost:5173) and [admin panel](http://localhost:5174). Check the backend at [liveness](http://localhost:5000/api/health) and [database readiness](http://localhost:5000/api/ready). Public registration creates a customer account. To use the admin panel with a fresh database, provision a designated local test account and set its `role` to `admin` in the development database. Add catalog and stock through the admin panel to try a storefront purchase.

From `backend/`, run `npm run typecheck` or `npm run test:smoke` to verify the backend. The smoke test uses dummy integration settings. From either web app directory, run `npm run lint` or `npm run build`. [Backend verification notes](backend/README.md)
