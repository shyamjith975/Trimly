# Trimly — Core Database ER Diagram

```mermaid
erDiagram
  users ||--o| user_profiles : has
  users ||--o{ user_roles : assigned
  roles ||--o{ user_roles : grants
  roles ||--o{ role_permissions : includes
  permissions ||--o{ role_permissions : defines
  users ||--o{ user_sessions : owns

  salons ||--o{ salon_branches : operates
  salons ||--o{ salon_documents : verifies
  salon_branches ||--o{ salon_staff : employs
  salon_branches ||--o{ salon_services : offers

  membership_plans ||--o{ memberships : instantiates
  users ||--o{ memberships : purchases
  salon_branches ||--o{ memberships : pinned_to
  memberships ||--o{ membership_credits : tracks
  membership_credits ||--o{ credit_transactions : logs
  memberships ||--o{ membership_transfers : transfers

  memberships ||--o{ appointments : books
  salon_branches ||--o{ appointments : hosts
  appointments ||--o{ appointment_services : includes

  memberships ||--o{ redemption_verification_tokens : issues
  memberships ||--o{ redemption_transactions : redeems
  salon_branches ||--o{ redemption_transactions : verifies

  memberships ||--o{ payment_transactions : billed_via
  payment_transactions ||--o{ payment_gateway_events : receives
  financial_ledger_accounts ||--o{ financial_ledger_entries : records
  salon_branches ||--o{ salon_payables : earns
  salon_settlements ||--o{ salon_payouts : disburses
```

See [schema.prisma](file:///Users/axim/Trimly/packages/database/prisma/schema.prisma) for the complete column-level definition, indexes, foreign keys, and constraints.
