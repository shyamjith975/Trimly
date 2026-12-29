# Trimly

Subscription-based salon membership platform and salon management SaaS.

## Monorepo Structure

- `apps/api` — NestJS + TypeScript REST API (`http://localhost:4000/api/v1`, OpenAPI at `/api/docs`)
- `apps/web-admin` — Next.js Super Admin Dashboard (`http://localhost:3000`)
- `apps/web-customer` — Next.js Customer Responsive Web (`http://localhost:3001`)
- `apps/web-salon` — Next.js Salon Partner Responsive Web (`http://localhost:3002`)
- `apps/mobile-customer` — React Native (Expo) Customer App
- `apps/mobile-salon` — React Native (Expo) Salon Partner App
- `packages/database` — PostgreSQL + Prisma schema, client & seed
- `packages/shared-types` — Shared enums, RBAC permissions, and API types
- `packages/design-tokens` — Shared Trimly color, typography, and spacing tokens

## Quick Start

1. Copy environment config:
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL and Redis:
   ```bash
   docker compose up -d
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Generate Prisma client, push schema, and seed RBAC + base plans:
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
5. Run apps:
   ```bash
   npm run api:dev
   npm run web:admin
   npm run web:customer
   npm run web:salon
   ```
   Mobile apps:
   ```bash
   npm run --workspace=@trimly/mobile-customer start
   npm run --workspace=@trimly/mobile-salon start
   ```

## Default Seed Accounts (Local Dev Only)

- Super Admin: `admin@trimly.local` / `TrimlyAdmin@2026`
- Salon Owner: `owner@velvetstudio.local` / `TrimlySalon@2026`
- Customer: `customer@trimly.local` / `TrimlyUser@2026`

## Documentation

- [Architecture](docs/architecture.md)
- [ER Diagram](docs/er-diagram.md)
