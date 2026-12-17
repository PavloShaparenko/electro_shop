# Electro Shop

Electronics webshop with a React frontend and PostgreSQL API.

**❗Work in Progress❗**

## Structure

```text
.
├── apps/
│   ├── api/                              # Node.js + TypeScript API
│   │   ├── migrations/                   # Database migrations
│   │   │   ├── 1794399929139_create-initial-schema.js
│   │   │   ├── 1794461883836_creating-basic-tables.js
│   │   │   ├── 1794516235369_creating-brands-and-categories-and-attributes.js
│   │   │   ├── 1794571915355_creating-products-table-and-environment.js
│   │   │   ├── 1794577058527_creating-addresses-and-wishlists.js
│   │   │   ├── 1795532938888_creating-orders.js
│   │   │   ├── 1795535959817_creating-categories.js
│   │   │   ├── 1796070347061_update-users.js
│   │   │   ├── 1796075580000_add-guest-cart-columns.js
│   │   │   ├── 1797025163000_add-is-active-to-brands.js
│   │   │   ├── 1797029403000_remove-carts-session-id.js
│   │   │   ├── 1797029500000_add-assembling-order-status.js
│   │   │   ├── 1797029600000_allow-non-enum-product-attributes.js
│   │   │   └── 1797029700000_translate-catalog-labels-to-english.js
│   │   ├── seeds/
│   │   │   └── seed_catalog.sql
│   │   ├── src/
│   │   │   ├── config/
│   │   │   │   └── env.ts
│   │   │   ├── db/
│   │   │   │   ├── carts.ts
│   │   │   │   ├── catalog.ts
│   │   │   │   ├── categories.ts
│   │   │   │   ├── health.ts
│   │   │   │   ├── refreshSessions.ts
│   │   │   │   └── users.ts
│   │   │   ├── domain/
│   │   │   │   ├── orderStatus.ts
│   │   │   │   ├── password.ts
│   │   │   │   └── tokens.ts
│   │   │   ├── errors/
│   │   │   │   └── AppError.ts
│   │   │   ├── http/
│   │   │   │   ├── handlers/
│   │   │   │   │   ├── catalog.ts
│   │   │   │   │   ├── categories.ts
│   │   │   │   │   └── health.ts
│   │   │   │   ├── middlewares/
│   │   │   │   │   ├── authRequired.ts
│   │   │   │   │   └── parseJson.ts
│   │   │   │   ├── routes/
│   │   │   │   │   ├── admin.ts
│   │   │   │   │   ├── auth.ts
│   │   │   │   │   ├── cart.ts
│   │   │   │   │   ├── catalog.ts
│   │   │   │   │   ├── me.ts
│   │   │   │   │   └── orders.ts
│   │   │   │   ├── cookies.ts
│   │   │   │   ├── cors.ts
│   │   │   │   ├── errorHandler.ts
│   │   │   │   ├── pipeline.ts
│   │   │   │   ├── router.ts
│   │   │   │   ├── server.ts
│   │   │   │   └── types.ts
│   │   │   ├── scripts/
│   │   │   │   └── seedCatalog.ts
│   │   │   ├── services/
│   │   │   │   ├── adminService.ts
│   │   │   │   ├── authService.ts
│   │   │   │   ├── cartService.ts
│   │   │   │   ├── catalogService.ts
│   │   │   │   ├── categoryService.ts
│   │   │   │   ├── orderService.ts
│   │   │   │   └── pool.ts
│   │   │   └── server.ts
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   ├── package-lock.json
│   │   ├── test.http
│   │   └── tsconfig.json
│   └── web/                              # React + Vite frontend
│       ├── src/
│       │   ├── api/client.ts
│       │   ├── auth/AuthContext.tsx
│       │   ├── components/
│       │   │   ├── Layout.tsx
│       │   │   ├── ProductCard.tsx
│       │   │   ├── QueryState.tsx
│       │   │   └── RouteGuards.tsx
│       │   ├── pages/
│       │   │   ├── AccountOrdersPage.tsx
│       │   │   ├── AdminOrdersPage.tsx
│       │   │   ├── AdminProductsPage.tsx
│       │   │   ├── AuthPages.tsx
│       │   │   ├── CartPage.tsx
│       │   │   ├── CatalogPage.tsx
│       │   │   ├── CheckoutPage.tsx
│       │   │   ├── HomePage.tsx
│       │   │   ├── OrderSuccessPage.tsx
│       │   │   ├── ProductPage.tsx
│       │   │   └── SearchPage.tsx
│       │   ├── styles/electro-shop.css
│       │   ├── types/api.ts
│       │   ├── App.tsx
│       │   ├── main.tsx
│       │   ├── utils.ts
│       │   └── vite-env.d.ts
│       ├── Dockerfile
│       ├── index.html
│       ├── package.json
│       ├── package-lock.json
│       ├── tsconfig.json
│       ├── tsconfig.node.json
│       └── vite.config.ts
├── tools/
│   └── catalog-etl/                      # Icecat catalog import tool
│       ├── src/01-sync-index.ts
│       ├── package.json
│       ├── package-lock.json
│       └── tsconfig.json
├── nginx/
│   └── default.conf                      # SPA routing and API proxy
├── .dockerignore
├── .gitignore
├── docker-compose.yml
├── package.json
├── package-lock.json
└── README.md
```

Local environment files, dependencies, build output and generated catalog data are not shown.

## Requirements

- Node.js 20 or newer
- npm
- PostgreSQL 14 or newer

## Installation

Install dependencies from the project root:

```powershell
npm install
npm install --prefix apps/api
npm install --prefix apps/web
```

Create `apps/api/.env`:

```dotenv
PORT=3000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173

DB_HOST=localhost
DB_PORT=5432
DB_NAME=*your_DB_name*
DB_USER=*your_DB_USER*
DB_PASSWORD=*your_DB_password*
DATABASE_URL=postgres://your_DB_USER:URL_ENCODED_PASSWORD@localhost:5432/your_DB_name

JWT_ACCESS_SECRET=replace-with-a-random-secret-at-least-32-characters
JWT_ACCESS_TTL=15m
REFRESH_TTL_DAYS=14
COOKIE_SECURE=false
```

Use the same database credentials for `DB_*` and `DATABASE_URL`. URL-encode the password if it contains reserved URL characters. Keep `.env` files private and out of version control.

For production, use `COOKIE_SECURE=true`, an HTTPS frontend origin, and a strong, privately managed `JWT_ACCESS_SECRET`.

If the frontend API URL differs from `http://localhost:3000/api/v1`, create `apps/web/.env`:

```dotenv
VITE_API_URL=http://localhost:3000/api/v1
VITE_CURRENCY=PLN
```

## Database setup

Create the PostgreSQL database and application role. Make sure `citext` is available; if it is not preinstalled, the migration role must be allowed to create the extension.

Apply migrations from the API package:

```powershell
cd apps/api
npm run migrate -- up
```

Load example catalog data from the project root or API package:

```powershell
npm run db:seed
```

The seed command requires `DATABASE_URL`; it reads this from the environment or `apps/api/.env`.

## Admin account

Register a user through the website or `POST /api/v1/auth/register`. New accounts have the `customer` role. To grant admin access, run this SQL from a trusted database session and replace the email:

```sql
UPDATE users
SET role = 'admin'
WHERE email = 'admin@example.com'
RETURNING id, email, role;
```

Log in again after changing the role to receive a session with admin access. Do not accept a role from public registration input.

## Run

After configuring `apps/api/.env` and starting PostgreSQL, run both development servers from the project root:

```powershell
npm run dev
```

The API and frontend run in the same terminal. Press `Ctrl+C` to stop them.

- Frontend: `http://localhost:5173`
- API: `http://localhost:3000`
- API base URL: `http://localhost:3000/api/v1`

## Docker

The repository includes a Docker Compose deployment with PostgreSQL 17, the Node.js API and Nginx:

```powershell
docker compose --env-file .env.docker up --build
```

Apply database migrations:

```powershell
docker compose --env-file .env.docker run --rm api npm run migrate -- up
```

Open `http://localhost`. Nginx serves the React build and forwards `/api/*` requests to the API container.

The stack uses the persistent `pg_data` volume. Stop it with:

```powershell
docker compose --env-file .env.docker down
```

Use `down -v` only if PostgreSQL data stored in the volume should also be deleted.

The API Docker image uses a multi-stage build and runs as the `node` user. The web Docker image builds the Vite application and serves it with Nginx.

## Commands

```powershell
npm run typecheck --prefix apps/api
npm run typecheck --prefix apps/web
npm run build --prefix apps/web
npm run db:seed
```

Database migrations:

```powershell
npm run migrate --prefix apps/api -- up
npm run migrate:down --prefix apps/api
```

## Recent project updates

- Added Dockerfiles for the API and web applications.
- Added Docker Compose for PostgreSQL, API and Nginx.
- Added Nginx SPA fallback and `/api/*` reverse proxying.
- Added `.env.docker` and `.dockerignore`.
- Added migrations for active brands, cart-session cleanup, assembling order status and non-enum product attributes.
- Added `apps/api/src/scripts/seedCatalog.ts` and the root `db:seed` command.
- Added `electro-shop.css` and retained `electro-shop-old.css` as legacy styling.
- Translated catalog categories, attributes and option labels to English, including existing databases.
- Switched displayed currency and date formatting to the English locale.
