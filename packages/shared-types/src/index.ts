export const RoleCodes = {
  CUSTOMER: 'customer',
  SALON_OWNER: 'salon_owner',
  SALON_MANAGER: 'salon_manager',
  SALON_RECEPTIONIST: 'salon_receptionist',
  SALON_STYLIST: 'salon_stylist',
  SALON_ACCOUNTANT: 'salon_accountant',
  SUPER_ADMIN: 'super_admin',
  OPS_MANAGER: 'ops_manager',
  FINANCE_MANAGER: 'finance_manager',
  CUSTOMER_SUPPORT: 'customer_support',
  SALON_ONBOARDING_MANAGER: 'salon_onboarding_manager',
  MARKETING_MANAGER: 'marketing_manager',
  ANALYST: 'analyst',
} as const;

export type RoleCode = (typeof RoleCodes)[keyof typeof RoleCodes];

export const Permissions = {
  // Admin & platform
  ADMIN_OVERVIEW_READ: 'admin:overview:read',
  USERS_READ: 'users:read',
  USERS_MANAGE: 'users:manage',
  ROLES_MANAGE: 'roles:manage',
  AUDIT_LOGS_READ: 'audit_logs:read',

  // Salons
  SALONS_READ: 'salons:read',
  SALONS_APPROVE: 'salons:approve',
  SALONS_MANAGE: 'salons:manage',
  SALON_STAFF_MANAGE: 'salon:staff:manage',
  SALON_SERVICES_MANAGE: 'salon:services:manage',

  // Memberships & Redemptions
  PLANS_READ: 'plans:read',
  PLANS_MANAGE: 'plans:manage',
  MEMBERSHIPS_READ: 'memberships:read',
  MEMBERSHIPS_PURCHASE: 'memberships:purchase',
  MEMBERSHIPS_TRANSFER_APPROVE: 'memberships:transfer:approve',
  REDEMPTIONS_VERIFY: 'redemptions:verify',
  REDEMPTIONS_EXECUTE: 'redemptions:execute',

  // Appointments
  APPOINTMENTS_READ: 'appointments:read',
  APPOINTMENTS_MANAGE: 'appointments:manage',

  // Finance & Settlements
  FINANCE_LEDGER_READ: 'finance:ledger:read',
  FINANCE_REFUND_INITIATE: 'finance:refund:initiate',
  SETTLEMENTS_MANAGE: 'settlements:manage',
  SALON_EARNINGS_READ: 'salon:earnings:read',
} as const;

export type PermissionCode = (typeof Permissions)[keyof typeof Permissions];

export const SalonStatuses = {
  SUBMITTED: 'SUBMITTED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
  INACTIVE: 'INACTIVE',
} as const;

export type SalonStatus = (typeof SalonStatuses)[keyof typeof SalonStatuses];

export const MembershipCategories = {
  INDIVIDUAL_MEN: 'INDIVIDUAL_MEN',
  INDIVIDUAL_WOMEN: 'INDIVIDUAL_WOMEN',
  CHILDREN: 'CHILDREN',
  COUPLE: 'COUPLE',
  FAMILY: 'FAMILY',
  PREMIUM: 'PREMIUM',
  ANNUAL_PREPAID: 'ANNUAL_PREPAID',
  CORPORATE: 'CORPORATE',
  PROMOTIONAL: 'PROMOTIONAL',
} as const;

export type MembershipCategory =
  (typeof MembershipCategories)[keyof typeof MembershipCategories];

export function formatInrFromPaise(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
}

export interface AuthUserDto {
  id: string;
  email: string | null;
  phone: string | null;
  fullName: string;
  roles: RoleCode[];
  permissions: PermissionCode[];
}

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUserDto;
}
