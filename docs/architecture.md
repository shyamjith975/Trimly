# Trimly — System Architecture (Milestone 1 Foundation)

## Overview

Trimly is a subscription-based salon membership platform and salon management SaaS consisting of three connected applications powered by one centralized backend and PostgreSQL database:

1. **Customer App** (`apps/web-customer`, `apps/mobile-customer`) — Android, iOS & responsive web.
2. **Salon Partner App** (`apps/web-salon`, `apps/mobile-salon`) — Android, iOS & responsive web.
3. **Super Admin Dashboard** (`apps/web-admin`) — Responsive desktop-first web control centre.

```mermaid
flowchart TB
  subgraph Clients
    CA[Customer Web & Mobile]
    SA[Salon Partner Web & Mobile]
    AD[Super Admin Dashboard]
  end

  subgraph Backend
    API[NestJS REST API + OpenAPI]
    AUTH[Auth & RBAC Engine]
    ADAPT[Provider Adapters: Payments / SMS / Email / Storage]
  end

  subgraph Data
    PG[(PostgreSQL 16 + Prisma)]
    RD[(Redis 7 Cache & Queues)]
  end

  CA --> API
  SA --> API
  AD --> API
  API --> AUTH
  API --> ADAPT
  API --> PG
  API --> RD
```

## Non-Negotiable Architecture Rules

- **Single-branch membership assignment:** Every active membership is pinned to one `salon_branch_id`. Cross-branch redemption is rejected unless a controlled transfer is approved.
- **Integer minor units:** All money is stored as integer minor units (`*Paise`) with explicit `currencyCode` (default `INR`).
- **Configurable pricing & allocations:** Prices, service credits, salon allocations, and platform allocations live in `membership_plans` and are snapshotted into `memberships` upon purchase.
- **Double-entry financial ledger:** `financial_ledger_accounts` and `financial_ledger_entries` track collections, deferred obligations, salon payables, platform revenue, refunds, chargebacks, and settlements independently of membership status.
- **Server-verified QR redemption:** Pass QR codes carry a short-lived, revocable opaque token (`redemption_verification_tokens`), never raw PII. Redemption uses idempotency keys and database transactions.
- **Strict RBAC:** Backend guards (`JwtAuthGuard`, `RolesGuard`, `PermissionsGuard`) enforce granular permissions across customer, salon staff, and admin roles.

## Milestone 1 Scope

- Monorepo setup (`npm workspaces` + `Turborepo`)
- Shared packages: `@trimly/design-tokens`, `@trimly/shared-types`, `@trimly/database`
- Complete PostgreSQL/Prisma schema covering identity, salons, memberships, appointments, redemptions, double-entry ledger, loyalty, support, AI consent, and audit logs
- Seed script for RBAC roles/permissions, sample admin account, sample salon, and configurable membership plans (e.g., ₹355/mo base plan with ₹300 salon allocation and ₹55 platform allocation)
- NestJS API with Auth (register, login, refresh, logout, `/me`), RBAC guards, Health check, OpenAPI docs at `/api/docs`, and read/write foundation endpoints for salons, membership plans, and admin overview
- Next.js responsive web shells for Super Admin, Customer, and Salon Partner
- React Native (Expo) mobile app scaffolds for Customer and Salon Partner
