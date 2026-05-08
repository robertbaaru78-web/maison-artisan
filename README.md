# Maison Artisan Backend

Production-grade Node.js, Express, PostgreSQL, Prisma, JWT, Redis, and Cloudinary backend for the Maison Artisan luxury furniture marketplace.

## Architecture

- `src/modules/auth`: registration, login, logout, refresh-token rotation, RBAC.
- `src/modules/products`: vendor/admin listing management, product search, filtering, pagination, inventory, image URLs.
- `src/modules/cart`: authenticated cart and cart item management.
- `src/modules/orders`: checkout from cart with stock decrement and transport quote capture.
- `src/modules/transport`: editable delivery zones and furniture-aware delivery pricing.
- `src/modules/admin`: secure user, vendor, order, inventory, and analytics APIs.
- `src/modules/uploads`: Cloudinary-backed image upload and optimization.
- `prisma/schema.prisma`: normalized PostgreSQL schema with indexes, enums, constraints, and audit/session tables.

## API

Auth:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `POST /api/auth/refresh-token`

Products:

- `GET /api/products?page=1&limit=20&q=sofa&category=sofas&sort=newest`
- `GET /api/products/:id`
- `POST /api/products`
- `PATCH /api/products/:id`
- `DELETE /api/products/:id`

Cart:

- `GET /api/cart`
- `POST /api/cart/add`
- `DELETE /api/cart/remove`

Orders:

- `POST /api/orders`
- `GET /api/orders/:id`

Admin:

- `GET /api/admin/users`
- `GET /api/admin/orders`
- `PATCH /api/admin/orders/:id`
- `GET /api/admin/vendors`
- `PATCH /api/admin/vendors/:id`
- `GET /api/admin/analytics`

Transport:

- `GET /api/transport/zones`
- `POST /api/transport/quote`
- `POST /api/transport/zones` admin only

Uploads:

- `POST /api/uploads/products` with multipart `images[]`

## Transport Cost Engine

The quote service calculates:

```text
Delivery Cost = Base Fee + (Distance x Rate Per KM) + Weight Adjustment + Oversized Furniture Fee
```

Admins can update zone pricing dynamically through `POST /api/transport/zones`.

## Local Development

```bash
cp .env.example .env
docker compose up -d postgres redis
npm install
npm run prisma:migrate
npm run seed
npm run dev
```

Health check:

```bash
curl http://localhost:4000/health
```

If you only need to confirm that port `4000` is reachable on a machine without npm installed, run:

```bash
node scripts/local-health-server.mjs
```

That fallback serves `/health` without dependencies. Use the full `npm run dev` flow for the production API routes.

Seeded admin:

- Email: `admin@maisonartisan.test`
- Password: `MaisonAdmin2026!`

## Frontend Integration

Set the React/Next.js frontend API base URL to:

```text
NEXT_PUBLIC_API_URL=http://localhost:4000
```

Use `credentials: "include"` when relying on HTTP-only cookies, or send the returned access token with:

```text
Authorization: Bearer <accessToken>
```

## Security

Implemented controls include bcrypt hashing, signed HTTP-only cookies, JWT expiration, refresh-token rotation, RBAC, rate limiting, CORS allow-listing, Helmet headers, request body limits, validation with Zod, Prisma parameterized queries, audit-log schema support, and archive-first product deletion.

For production, configure strong secrets, Cloudinary credentials, managed PostgreSQL, managed Redis, HTTPS at the load balancer or NGINX layer, and run `npm run prisma:deploy` during release.

## Deployment Targets

This project is ready for Railway, Render, DigitalOcean, or AWS:

- `Dockerfile` for container builds.
- `docker-compose.yml` for local infrastructure.
- `nginx.conf` for reverse proxy deployments.
- `ecosystem.config.cjs` for PM2 cluster mode.
- `.github/workflows/ci.yml` for CI build verification.
