import {
  PrismaClient,
  MembershipCategory,
  BillingInterval,
  SalonStatus,
  LedgerAccountType,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const PERMISSIONS = [
  { code: 'admin:overview:read', module: 'admin', description: 'View admin overview metrics' },
  { code: 'users:read', module: 'users', description: 'View users and profiles' },
  { code: 'users:manage', module: 'users', description: 'Suspend, restore, or manage users' },
  { code: 'roles:manage', module: 'rbac', description: 'Manage roles and permissions' },
  { code: 'audit_logs:read', module: 'audit', description: 'Read audit and admin activity logs' },
  { code: 'salons:read', module: 'salons', description: 'View salons and branches' },
  { code: 'salons:approve', module: 'salons', description: 'Approve, reject, or suspend salons' },
  { code: 'salons:manage', module: 'salons', description: 'Manage salon profiles and branches' },
  { code: 'salon:staff:manage', module: 'salons', description: 'Manage salon staff' },
  { code: 'salon:services:manage', module: 'salons', description: 'Manage salon services and pricing' },
  { code: 'plans:read', module: 'memberships', description: 'View membership plans' },
  { code: 'plans:manage', module: 'memberships', description: 'Create and edit membership plans' },
  { code: 'memberships:read', module: 'memberships', description: 'View memberships' },
  { code: 'memberships:purchase', module: 'memberships', description: 'Purchase memberships' },
  { code: 'memberships:transfer:approve', module: 'memberships', description: 'Approve branch transfers' },
  { code: 'redemptions:verify', module: 'redemptions', description: 'Verify membership QR passes' },
  { code: 'redemptions:execute', module: 'redemptions', description: 'Execute service redemptions' },
  { code: 'appointments:read', module: 'appointments', description: 'View appointments' },
  { code: 'appointments:manage', module: 'appointments', description: 'Manage appointments' },
  { code: 'finance:ledger:read', module: 'finance', description: 'View financial ledger entries' },
  { code: 'finance:refund:initiate', module: 'finance', description: 'Initiate authorised refunds' },
  { code: 'settlements:manage', module: 'finance', description: 'Manage salon settlements and payouts' },
  { code: 'salon:earnings:read', module: 'finance', description: 'View salon earnings and payouts' },
];

const ROLE_DEFINITIONS: Array<{
  code: string;
  name: string;
  description: string;
  permissions: string[];
}> = [
  {
    code: 'super_admin',
    name: 'Super Admin',
    description: 'Full platform control across all modules',
    permissions: PERMISSIONS.map((p) => p.code),
  },
  {
    code: 'ops_manager',
    name: 'Operations Manager',
    description: 'Salon operations, approvals, transfers, and appointments',
    permissions: [
      'admin:overview:read',
      'users:read',
      'salons:read',
      'salons:approve',
      'salons:manage',
      'plans:read',
      'memberships:read',
      'memberships:transfer:approve',
      'appointments:read',
      'appointments:manage',
      'audit_logs:read',
    ],
  },
  {
    code: 'finance_manager',
    name: 'Finance Manager',
    description: 'Ledger, refunds, settlements, and reconciliation',
    permissions: [
      'admin:overview:read',
      'salons:read',
      'memberships:read',
      'finance:ledger:read',
      'finance:refund:initiate',
      'settlements:manage',
      'audit_logs:read',
    ],
  },
  {
    code: 'customer_support',
    name: 'Customer Support',
    description: 'Customer lookup, bookings, and support resolution',
    permissions: ['users:read', 'salons:read', 'memberships:read', 'appointments:read'],
  },
  {
    code: 'salon_onboarding_manager',
    name: 'Salon Onboarding Manager',
    description: 'Review and approve partner salon applications',
    permissions: ['salons:read', 'salons:approve', 'salons:manage'],
  },
  {
    code: 'marketing_manager',
    name: 'Marketing Manager',
    description: 'Plans, promotions, and analytics',
    permissions: ['admin:overview:read', 'plans:read', 'salons:read'],
  },
  {
    code: 'analyst',
    name: 'Analyst',
    description: 'Read-only platform analytics',
    permissions: ['admin:overview:read', 'salons:read', 'plans:read', 'memberships:read', 'finance:ledger:read'],
  },
  {
    code: 'salon_owner',
    name: 'Salon Owner',
    description: 'Owns salon profile, staff, services, redemptions, and earnings',
    permissions: [
      'salons:read',
      'salons:manage',
      'salon:staff:manage',
      'salon:services:manage',
      'plans:read',
      'memberships:read',
      'redemptions:verify',
      'redemptions:execute',
      'appointments:read',
      'appointments:manage',
      'salon:earnings:read',
    ],
  },
  {
    code: 'salon_manager',
    name: 'Branch Manager',
    description: 'Manages branch operations, redemptions, and appointments',
    permissions: [
      'salons:read',
      'salon:services:manage',
      'redemptions:verify',
      'redemptions:execute',
      'appointments:read',
      'appointments:manage',
    ],
  },
  {
    code: 'salon_receptionist',
    name: 'Receptionist',
    description: 'Handles bookings and QR verification',
    permissions: ['salons:read', 'redemptions:verify', 'appointments:read', 'appointments:manage'],
  },
  {
    code: 'salon_stylist',
    name: 'Stylist',
    description: 'Views assigned appointments and completes redemptions',
    permissions: ['appointments:read', 'redemptions:verify', 'redemptions:execute'],
  },
  {
    code: 'salon_accountant',
    name: 'Salon Accountant',
    description: 'Views salon earnings and settlement history',
    permissions: ['salon:earnings:read', 'salons:read'],
  },
  {
    code: 'customer',
    name: 'Customer',
    description: 'Discovers salons, purchases memberships, and books appointments',
    permissions: ['salons:read', 'plans:read', 'memberships:read', 'memberships:purchase', 'appointments:read', 'appointments:manage'],
  },
];

const LEDGER_ACCOUNTS = [
  { code: 'GATEWAY_CLEARING', name: 'Payment Gateway Clearing', type: LedgerAccountType.ASSET },
  { code: 'DEFERRED_MEMBERSHIP_LIABILITY', name: 'Deferred Membership Obligation', type: LedgerAccountType.LIABILITY },
  { code: 'SALON_PAYABLE', name: 'Partner Salon Payable', type: LedgerAccountType.LIABILITY },
  { code: 'TRIMLY_PLATFORM_REVENUE', name: 'Trimly Platform Revenue', type: LedgerAccountType.REVENUE },
  { code: 'GATEWAY_FEES', name: 'Payment Gateway Charges', type: LedgerAccountType.EXPENSE },
  { code: 'TAX_PAYABLE_GST', name: 'GST Output Tax Payable', type: LedgerAccountType.LIABILITY },
  { code: 'REFUNDS_CONTRA', name: 'Customer Refunds', type: LedgerAccountType.EXPENSE },
];

async function main() {
  console.log('Seeding Trimly database...');

  // 1. Permissions
  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { module: perm.module, description: perm.description },
      create: perm,
    });
  }
  const allPermissions = await prisma.permission.findMany();
  const permByCode = new Map(allPermissions.map((p) => [p.code, p.id]));

  // 2. Roles & RolePermissions
  for (const roleDef of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { code: roleDef.code },
      update: { name: roleDef.name, description: roleDef.description },
      create: {
        code: roleDef.code,
        name: roleDef.name,
        description: roleDef.description,
      },
    });

    for (const permCode of roleDef.permissions) {
      const permId = permByCode.get(permCode);
      if (!permId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permId } },
        update: {},
        create: { roleId: role.id, permissionId: permId },
      });
    }
  }

  // 3. Financial Ledger Accounts
  for (const acc of LEDGER_ACCOUNTS) {
    await prisma.financialLedgerAccount.upsert({
      where: { code: acc.code },
      update: { name: acc.name, type: acc.type },
      create: acc,
    });
  }

  // 4. Dev Users
  const adminRole = await prisma.role.findUniqueOrThrow({ where: { code: 'super_admin' } });
  const ownerRole = await prisma.role.findUniqueOrThrow({ where: { code: 'salon_owner' } });
  const customerRole = await prisma.role.findUniqueOrThrow({ where: { code: 'customer' } });

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@trimly.local' },
    update: {},
    create: {
      email: 'admin@trimly.local',
      phone: '+919900000001',
      passwordHash: await bcrypt.hash('TrimlyAdmin@2026', 10),
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      profile: {
        create: {
          fullName: 'Trimly Super Admin',
          city: 'Bengaluru',
          state: 'Karnataka',
        },
      },
      userRoles: { create: { roleId: adminRole.id } },
    },
  });

  const ownerUser = await prisma.user.upsert({
    where: { email: 'owner@velvetstudio.local' },
    update: {},
    create: {
      email: 'owner@velvetstudio.local',
      phone: '+919900000002',
      passwordHash: await bcrypt.hash('TrimlySalon@2026', 10),
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      profile: {
        create: {
          fullName: 'Rohan Mehta',
          city: 'Bengaluru',
          state: 'Karnataka',
        },
      },
      userRoles: { create: { roleId: ownerRole.id } },
    },
  });

  await prisma.user.upsert({
    where: { email: 'customer@trimly.local' },
    update: {},
    create: {
      email: 'customer@trimly.local',
      phone: '+919900000003',
      passwordHash: await bcrypt.hash('TrimlyUser@2026', 10),
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      profile: {
        create: {
          fullName: 'Aarav Sharma',
          city: 'Bengaluru',
          state: 'Karnataka',
        },
      },
      userRoles: { create: { roleId: customerRole.id } },
      rewardWallet: { create: { points: 150 } },
    },
  });

  // 5. Sample Approved Salon & Branch
  const salon = await prisma.salon.upsert({
    where: { slug: 'velvet-grooming-studio' },
    update: {},
    create: {
      ownerUserId: ownerUser.id,
      businessName: 'Velvet Grooming Studio',
      slug: 'velvet-grooming-studio',
      description: 'Independent modern grooming salon accepting Trimly monthly memberships.',
      businessPhone: '+918040001122',
      businessEmail: 'hello@velvetstudio.local',
      status: SalonStatus.APPROVED,
      approvedAt: new Date(),
      statusHistory: {
        create: {
          toStatus: SalonStatus.APPROVED,
          reason: 'Initial seed verification',
          actorId: adminUser.id,
        },
      },
    },
  });

  let branch = await prisma.salonBranch.findFirst({
    where: { salonId: salon.id, name: 'Indiranagar Flagship' },
  });
  if (!branch) {
    branch = await prisma.salonBranch.create({
      data: {
        salonId: salon.id,
        name: 'Indiranagar Flagship',
        addressLine1: '100 Feet Road, HAL 2nd Stage',
        area: 'Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560038',
        latitude: 12.9716,
        longitude: 77.6412,
        phone: '+918040001122',
        isPrimary: true,
        status: SalonStatus.APPROVED,
        ratingAverage: 4.8,
        ratingCount: 128,
      },
    });
  }

  const haircutCat = await prisma.salonServiceCategory.upsert({
    where: { name: 'Haircut & Styling' },
    update: {},
    create: { name: 'Haircut & Styling', description: 'Classic and modern haircuts', sortOrder: 1 },
  });

  const beardCat = await prisma.salonServiceCategory.upsert({
    where: { name: 'Beard & Shave' },
    update: {},
    create: { name: 'Beard & Shave', description: 'Beard trimming and grooming', sortOrder: 2 },
  });

  const existingHaircut = await prisma.salonService.findFirst({
    where: { branchId: branch.id, name: 'Classic Haircut & Wash' },
  });
  const haircutService =
    existingHaircut ??
    (await prisma.salonService.create({
      data: {
        branchId: branch.id,
        categoryId: haircutCat.id,
        name: 'Classic Haircut & Wash',
        description: 'Precision cut, wash, and light styling.',
        durationMinutes: 30,
        standardPricePaise: 30000,
        isMembershipEligible: true,
      },
    }));

  const existingBeard = await prisma.salonService.findFirst({
    where: { branchId: branch.id, name: 'Signature Beard Trim' },
  });
  const beardService =
    existingBeard ??
    (await prisma.salonService.create({
      data: {
        branchId: branch.id,
        categoryId: beardCat.id,
        name: 'Signature Beard Trim',
        description: 'Hot towel prep and sharp beard shaping.',
        durationMinutes: 20,
        standardPricePaise: 20000,
        isMembershipEligible: true,
      },
    }));

  // 6. Configurable Membership Plans (integer minor units / paise)
  const plans = [
    {
      code: 'MEN_MONTHLY_ESSENTIAL',
      name: "Men's Essential Monthly",
      description: '2 defined grooming sessions per month at your selected partner salon.',
      category: MembershipCategory.INDIVIDUAL_MEN,
      billingInterval: BillingInterval.MONTHLY,
      durationDays: 30,
      pricePaise: 35500, // ₹355
      salonAllocationPaise: 30000, // ₹300
      platformAllocationPaise: 5500, // ₹55
      includedCredits: 2,
      maxCarryForwardCredits: 0,
      maxFamilyMembers: 1,
      isSharedPool: false,
    },
    {
      code: 'WOMEN_MONTHLY_BEAUTY',
      name: "Women's Beauty Monthly",
      description: '2 curated beauty & hair care sessions per month at your assigned salon.',
      category: MembershipCategory.INDIVIDUAL_WOMEN,
      billingInterval: BillingInterval.MONTHLY,
      durationDays: 30,
      pricePaise: 79900, // ₹799
      salonAllocationPaise: 68000, // ₹680
      platformAllocationPaise: 11900, // ₹119
      includedCredits: 2,
      maxCarryForwardCredits: 1,
      maxFamilyMembers: 1,
      isSharedPool: false,
    },
    {
      code: 'FAMILY_MONTHLY_SHARED',
      name: 'Family Shared Monthly',
      description: 'Up to 4 family members sharing 6 grooming credits at one salon branch.',
      category: MembershipCategory.FAMILY,
      billingInterval: BillingInterval.MONTHLY,
      durationDays: 30,
      pricePaise: 129900, // ₹1,299
      salonAllocationPaise: 110000, // ₹1,100
      platformAllocationPaise: 19900, // ₹199
      includedCredits: 6,
      maxCarryForwardCredits: 1,
      maxFamilyMembers: 4,
      isSharedPool: true,
    },
    {
      code: 'MEN_ANNUAL_PREPAID',
      name: "Men's Annual Prepaid",
      description: '12 months of predictable grooming (24 total credits) with savings.',
      category: MembershipCategory.ANNUAL_PREPAID,
      billingInterval: BillingInterval.ANNUAL,
      durationDays: 365,
      pricePaise: 390000, // ₹3,900
      salonAllocationPaise: 330000, // ₹3,300
      platformAllocationPaise: 60000, // ₹600
      includedCredits: 24,
      maxCarryForwardCredits: 2,
      maxFamilyMembers: 1,
      isSharedPool: false,
    },
  ];

  for (const planData of plans) {
    const plan = await prisma.membershipPlan.upsert({
      where: { code: planData.code },
      update: {},
      create: planData,
    });

    if (plan.code === 'MEN_MONTHLY_ESSENTIAL' || plan.code === 'MEN_ANNUAL_PREPAID') {
      await prisma.membershipPlanService.upsert({
        where: { planId_salonServiceId: { planId: plan.id, salonServiceId: haircutService.id } },
        update: {},
        create: { planId: plan.id, salonServiceId: haircutService.id, creditsCost: 1 },
      });
      await prisma.membershipPlanService.upsert({
        where: { planId_salonServiceId: { planId: plan.id, salonServiceId: beardService.id } },
        update: {},
        create: { planId: plan.id, salonServiceId: beardService.id, creditsCost: 1 },
      });
    }
  }

  console.log('Trimly seed completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
