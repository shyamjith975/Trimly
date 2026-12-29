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

const ROLE_DEFINITIONS = [
  { code: 'super_admin', name: 'Super Admin', description: 'Full platform control', permissions: PERMISSIONS.map((p) => p.code) },
  {
    code: 'ops_manager',
    name: 'Operations Manager',
    description: 'Salon operations, approvals, transfers, and appointments',
    permissions: ['admin:overview:read', 'users:read', 'salons:read', 'salons:approve', 'salons:manage', 'plans:read', 'memberships:read', 'memberships:transfer:approve', 'appointments:read', 'appointments:manage', 'audit_logs:read'],
  },
  {
    code: 'finance_manager',
    name: 'Finance Manager',
    description: 'Ledger, refunds, settlements, and reconciliation',
    permissions: ['admin:overview:read', 'salons:read', 'memberships:read', 'finance:ledger:read', 'finance:refund:initiate', 'settlements:manage', 'audit_logs:read'],
  },
  { code: 'customer_support', name: 'Customer Support', description: 'Customer lookup and support', permissions: ['users:read', 'salons:read', 'memberships:read', 'appointments:read'] },
  { code: 'salon_onboarding_manager', name: 'Salon Onboarding Manager', description: 'Approve partner salons', permissions: ['salons:read', 'salons:approve', 'salons:manage'] },
  { code: 'marketing_manager', name: 'Marketing Manager', description: 'Plans and promotions', permissions: ['admin:overview:read', 'plans:read', 'salons:read'] },
  { code: 'analyst', name: 'Analyst', description: 'Read-only platform analytics', permissions: ['admin:overview:read', 'salons:read', 'plans:read', 'memberships:read', 'finance:ledger:read'] },
  {
    code: 'salon_owner',
    name: 'Salon Owner',
    description: 'Owns salon profile, staff, services, redemptions, and earnings',
    permissions: ['salons:read', 'salons:manage', 'salon:staff:manage', 'salon:services:manage', 'plans:read', 'memberships:read', 'redemptions:verify', 'redemptions:execute', 'appointments:read', 'appointments:manage', 'salon:earnings:read'],
  },
  { code: 'salon_manager', name: 'Branch Manager', description: 'Manages branch operations', permissions: ['salons:read', 'salon:services:manage', 'redemptions:verify', 'redemptions:execute', 'appointments:read', 'appointments:manage'] },
  { code: 'salon_receptionist', name: 'Receptionist', description: 'Bookings and QR verification', permissions: ['salons:read', 'redemptions:verify', 'appointments:read', 'appointments:manage'] },
  { code: 'salon_stylist', name: 'Stylist', description: 'Assigned appointments and redemptions', permissions: ['appointments:read', 'redemptions:verify', 'redemptions:execute'] },
  { code: 'salon_accountant', name: 'Salon Accountant', description: 'Salon earnings and settlements', permissions: ['salon:earnings:read', 'salons:read'] },
  { code: 'customer', name: 'Customer', description: 'Discover salons, memberships, bookings', permissions: ['salons:read', 'plans:read', 'memberships:read', 'memberships:purchase', 'appointments:read', 'appointments:manage'] },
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

const KERALA_SALONS = [
  {
    slug: 'velvet-grooming-studio',
    businessName: 'Velvet Grooming Studio',
    ownerEmail: 'owner@velvetstudio.local',
    ownerName: 'Rohan Mehta',
    ownerPhone: '+919900000002',
    businessPhone: '+914954001122',
    businessEmail: 'hello@velvetstudio.local',
    description: 'Signature men’s and unisex grooming lounge in the heart of Kozhikode accepting Trimly memberships.',
    branchName: 'Mavoor Road Flagship',
    addressLine1: '2nd Floor, HiLITE Avenue, Mavoor Road',
    area: 'Mavoor Road',
    city: 'Kozhikode',
    state: 'Kerala',
    pincode: '673004',
    latitude: 11.2588,
    longitude: 75.7804,
    ratingAverage: 4.8,
    ratingCount: 214,
    services: [
      { name: 'Classic Haircut & Wash', category: 'Haircut & Styling', duration: 30, pricePaise: 30000, eligible: true },
      { name: 'Signature Beard Trim', category: 'Beard & Shave', duration: 20, pricePaise: 20000, eligible: true },
      { name: 'Detan & Cleanup', category: 'Skin & Facials', duration: 40, pricePaise: 55000, eligible: false },
    ],
  },
  {
    slug: 'malabar-blade-co',
    businessName: 'Malabar Blade & Co.',
    ownerEmail: 'owner@malabarblade.local',
    ownerName: 'Faisal Rahman',
    ownerPhone: '+919900000011',
    businessPhone: '+914844012233',
    businessEmail: 'desk@malabarblade.local',
    description: 'Modern barbershop and styling studio serving Panampilly Nagar professionals with predictable monthly plans.',
    branchName: 'Panampilly Nagar Studio',
    addressLine1: 'Main Avenue, Panampilly Nagar',
    area: 'Panampilly Nagar',
    city: 'Kochi',
    state: 'Kerala',
    pincode: '682036',
    latitude: 9.9612,
    longitude: 76.2981,
    ratingAverage: 4.9,
    ratingCount: 342,
    services: [
      { name: 'Executive Haircut', category: 'Haircut & Styling', duration: 35, pricePaise: 35000, eligible: true },
      { name: 'Hot Towel Beard Sculpt', category: 'Beard & Shave', duration: 25, pricePaise: 25000, eligible: true },
      { name: 'Keratin Express Spa', category: 'Hair Treatments', duration: 60, pricePaise: 120000, eligible: false },
    ],
  },
  {
    slug: 'travancore-salon-spa',
    businessName: 'Travancore Salon & Beauty',
    ownerEmail: 'owner@travancoresalon.local',
    ownerName: 'Ananya Nair',
    ownerPhone: '+919900000012',
    businessPhone: '+914714023344',
    businessEmail: 'care@travancoresalon.local',
    description: 'Full-service family and women’s beauty parlour in Kowdiar with verified hair, skin, and kids grooming.',
    branchName: 'Kowdiar Square',
    addressLine1: 'Golf Links Road, Kowdiar',
    area: 'Kowdiar',
    city: 'Thiruvananthapuram',
    state: 'Kerala',
    pincode: '695003',
    latitude: 8.5241,
    longitude: 76.9565,
    ratingAverage: 4.7,
    ratingCount: 189,
    services: [
      { name: 'Precision Haircut', category: 'Haircut & Styling', duration: 35, pricePaise: 35000, eligible: true },
      { name: 'Threading & Basic Cleanup', category: 'Women’s Beauty', duration: 30, pricePaise: 40000, eligible: true },
      { name: 'Kids Styling Cut', category: 'Kids Grooming', duration: 20, pricePaise: 20000, eligible: true },
    ],
  },
  {
    slug: 'cultural-crowns-thrissur',
    businessName: 'Cultural Crowns Lounge',
    ownerEmail: 'owner@culturalcrowns.local',
    ownerName: 'Vivek Menon',
    ownerPhone: '+919900000013',
    businessPhone: '+914874034455',
    businessEmail: 'hello@culturalcrowns.local',
    description: 'Independent unisex salon near Swaraj Round offering transparent monthly grooming and wedding packages.',
    branchName: 'Swaraj Round West',
    addressLine1: 'Kuruppam Road, Near Swaraj Round',
    area: 'Swaraj Round',
    city: 'Thrissur',
    state: 'Kerala',
    pincode: '680001',
    latitude: 10.5276,
    longitude: 76.2144,
    ratingAverage: 4.6,
    ratingCount: 147,
    services: [
      { name: 'Classic Haircut & Finish', category: 'Haircut & Styling', duration: 30, pricePaise: 28000, eligible: true },
      { name: 'Beard Trim & Line-Up', category: 'Beard & Shave', duration: 20, pricePaise: 18000, eligible: true },
      { name: 'Groom Pre-Wedding Glow', category: 'Skin & Facials', duration: 60, pricePaise: 180000, eligible: false },
    ],
  },
  {
    slug: 'coastal-crest-edappally',
    businessName: 'Coastal Crest Grooming',
    ownerEmail: 'owner@coastalcrest.local',
    ownerName: 'Nikhil Thomas',
    ownerPhone: '+919900000014',
    businessPhone: '+914844045566',
    businessEmail: 'team@coastalcrest.local',
    description: 'High-throughput contemporary salon serving Edappally IT & student communities with QR-verified check-ins.',
    branchName: 'Edappally Junction',
    addressLine1: 'Metro Pillar 382, Edappally Toll',
    area: 'Edappally',
    city: 'Kochi',
    state: 'Kerala',
    pincode: '682024',
    latitude: 10.0261,
    longitude: 76.3125,
    ratingAverage: 4.8,
    ratingCount: 276,
    services: [
      { name: 'Fade & Hair Wash', category: 'Haircut & Styling', duration: 30, pricePaise: 32000, eligible: true },
      { name: 'Beard Styling & Oil Massage', category: 'Beard & Shave', duration: 25, pricePaise: 22000, eligible: true },
      { name: 'Scalp Detox Treatment', category: 'Hair Treatments', duration: 45, pricePaise: 75000, eligible: false },
    ],
  },
];

const PLANS = [
  {
    code: 'MEN_BASIC_355',
    name: 'Basic Grooming',
    description: '2 defined monthly haircut sessions at your assigned partner salon with QR check-in.',
    category: MembershipCategory.INDIVIDUAL_MEN,
    billingInterval: BillingInterval.MONTHLY,
    durationDays: 30,
    pricePaise: 35500,
    salonAllocationPaise: 30000,
    platformAllocationPaise: 5500,
    includedCredits: 2,
    maxCarryForwardCredits: 0,
    maxFamilyMembers: 1,
    isSharedPool: false,
  },
  {
    code: 'MEN_PREMIUM_499',
    name: 'Premium Grooming',
    description: '2 premium grooming sessions per month with priority appointment booking.',
    category: MembershipCategory.PREMIUM,
    billingInterval: BillingInterval.MONTHLY,
    durationDays: 30,
    pricePaise: 49900,
    salonAllocationPaise: 40000,
    platformAllocationPaise: 9900,
    includedCredits: 2,
    maxCarryForwardCredits: 1,
    maxFamilyMembers: 1,
    isSharedPool: false,
  },
  {
    code: 'MEN_ELITE_699',
    name: 'Elite Grooming',
    description: '2 elite grooming sessions plus AI Style Studio preview access and priority weekend slots.',
    category: MembershipCategory.PREMIUM,
    billingInterval: BillingInterval.MONTHLY,
    durationDays: 30,
    pricePaise: 69900,
    salonAllocationPaise: 50000,
    platformAllocationPaise: 19900,
    includedCredits: 2,
    maxCarryForwardCredits: 1,
    maxFamilyMembers: 1,
    isSharedPool: false,
  },
  {
    code: 'WOMEN_BEAUTY_799',
    name: "Women's Beauty Monthly",
    description: '2 curated beauty & hair care credits per month (defined services, no unlimited claims).',
    category: MembershipCategory.INDIVIDUAL_WOMEN,
    billingInterval: BillingInterval.MONTHLY,
    durationDays: 30,
    pricePaise: 79900,
    salonAllocationPaise: 68000,
    platformAllocationPaise: 11900,
    includedCredits: 2,
    maxCarryForwardCredits: 1,
    maxFamilyMembers: 1,
    isSharedPool: false,
  },
  {
    code: 'KIDS_MONTHLY_299',
    name: 'Kids Grooming',
    description: '2 children’s haircuts per month with parent-managed appointments and birthday rewards.',
    category: MembershipCategory.CHILDREN,
    billingInterval: BillingInterval.MONTHLY,
    durationDays: 30,
    pricePaise: 29900,
    salonAllocationPaise: 24900,
    platformAllocationPaise: 5000,
    includedCredits: 2,
    maxCarryForwardCredits: 0,
    maxFamilyMembers: 1,
    isSharedPool: false,
  },
  {
    code: 'FAMILY_STARTER_699',
    name: 'Family Starter (2 Adults)',
    description: 'Couple / 2-adult household membership with 4 combined monthly grooming credits.',
    category: MembershipCategory.COUPLE,
    billingInterval: BillingInterval.MONTHLY,
    durationDays: 30,
    pricePaise: 69900,
    salonAllocationPaise: 58000,
    platformAllocationPaise: 11900,
    includedCredits: 4,
    maxCarryForwardCredits: 1,
    maxFamilyMembers: 2,
    isSharedPool: true,
  },
  {
    code: 'FAMILY_PLUS_899',
    name: 'Family Plus (2 Adults + 1 Child)',
    description: 'Household plan covering 3 members with 5 shared monthly service credits.',
    category: MembershipCategory.FAMILY,
    billingInterval: BillingInterval.MONTHLY,
    durationDays: 30,
    pricePaise: 89900,
    salonAllocationPaise: 76000,
    platformAllocationPaise: 13900,
    includedCredits: 5,
    maxCarryForwardCredits: 1,
    maxFamilyMembers: 3,
    isSharedPool: true,
  },
  {
    code: 'FAMILY_MAX_1099',
    name: 'Family Max (2 Adults + 2 Children)',
    description: 'Full household membership with 6 monthly service credits at one assigned branch.',
    category: MembershipCategory.FAMILY,
    billingInterval: BillingInterval.MONTHLY,
    durationDays: 30,
    pricePaise: 109900,
    salonAllocationPaise: 93000,
    platformAllocationPaise: 16900,
    includedCredits: 6,
    maxCarryForwardCredits: 2,
    maxFamilyMembers: 4,
    isSharedPool: true,
  },
  {
    code: 'ANNUAL_PREPAID_3799',
    name: 'Annual Prepaid Basic',
    description: '12 months of predictable grooming (24 credits). Save ₹461 vs monthly ₹355 plan.',
    category: MembershipCategory.ANNUAL_PREPAID,
    billingInterval: BillingInterval.ANNUAL,
    durationDays: 365,
    pricePaise: 379900,
    salonAllocationPaise: 320000,
    platformAllocationPaise: 59900,
    includedCredits: 24,
    maxCarryForwardCredits: 2,
    maxFamilyMembers: 1,
    isSharedPool: false,
  },
  {
    code: 'CORPORATE_EMPLOYEE_299',
    name: 'Corporate Employee Benefit',
    description: 'Employer-sponsored monthly grooming membership for teams (50+ employees).',
    category: MembershipCategory.CORPORATE,
    billingInterval: BillingInterval.MONTHLY,
    durationDays: 30,
    pricePaise: 29900,
    salonAllocationPaise: 25400,
    platformAllocationPaise: 4500,
    includedCredits: 2,
    maxCarryForwardCredits: 0,
    maxFamilyMembers: 1,
    isSharedPool: false,
  },
];

async function main() {
  console.log('Seeding Trimly Kerala launch database...');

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
      create: { code: roleDef.code, name: roleDef.name, description: roleDef.description },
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

  const adminRole = await prisma.role.findUniqueOrThrow({ where: { code: 'super_admin' } });
  const ownerRole = await prisma.role.findUniqueOrThrow({ where: { code: 'salon_owner' } });
  const customerRole = await prisma.role.findUniqueOrThrow({ where: { code: 'customer' } });

  // 4. Super Admin & Customer Accounts
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@trimly.local' },
    update: {},
    create: {
      email: 'admin@trimly.local',
      phone: '+919900000001',
      passwordHash: await bcrypt.hash('TrimlyAdmin@2026', 10),
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      profile: { create: { fullName: 'Trimly Super Admin', city: 'Kochi', state: 'Kerala' } },
      userRoles: { create: { roleId: adminRole.id } },
    },
  });

  const customerUser = await prisma.user.upsert({
    where: { email: 'customer@trimly.local' },
    update: {},
    create: {
      email: 'customer@trimly.local',
      phone: '+919900000003',
      passwordHash: await bcrypt.hash('TrimlyUser@2026', 10),
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      profile: { create: { fullName: 'Aarav Menon', city: 'Kozhikode', state: 'Kerala' } },
      userRoles: { create: { roleId: customerRole.id } },
      rewardWallet: { create: { points: 150 } },
    },
  });

  // 5. Seed 5 Real Kerala Partner Salons
  const createdBranches: Array<{ id: string; salonName: string; name: string }> = [];
  for (const s of KERALA_SALONS) {
    const owner = await prisma.user.upsert({
      where: { email: s.ownerEmail },
      update: {},
      create: {
        email: s.ownerEmail,
        phone: s.ownerPhone,
        passwordHash: await bcrypt.hash('TrimlySalon@2026', 10),
        emailVerifiedAt: new Date(),
        phoneVerifiedAt: new Date(),
        profile: { create: { fullName: s.ownerName, city: s.city, state: s.state } },
        userRoles: { create: { roleId: ownerRole.id } },
      },
    });

    const salon = await prisma.salon.upsert({
      where: { slug: s.slug },
      update: { description: s.description, status: SalonStatus.APPROVED },
      create: {
        ownerUserId: owner.id,
        businessName: s.businessName,
        slug: s.slug,
        description: s.description,
        businessPhone: s.businessPhone,
        businessEmail: s.businessEmail,
        status: SalonStatus.APPROVED,
        approvedAt: new Date(),
        statusHistory: {
          create: { toStatus: SalonStatus.APPROVED, reason: 'Kerala Launch Partner Verification', actorId: adminUser.id },
        },
      },
    });

    let branch = await prisma.salonBranch.findFirst({
      where: { salonId: salon.id, name: s.branchName },
    });
    if (!branch) {
      branch = await prisma.salonBranch.create({
        data: {
          salonId: salon.id,
          name: s.branchName,
          addressLine1: s.addressLine1,
          area: s.area,
          city: s.city,
          state: s.state,
          pincode: s.pincode,
          latitude: s.latitude,
          longitude: s.longitude,
          phone: s.businessPhone,
          isPrimary: true,
          status: SalonStatus.APPROVED,
          ratingAverage: s.ratingAverage,
          ratingCount: s.ratingCount,
        },
      });
    } else {
      await prisma.salonBranch.update({
        where: { id: branch.id },
        data: {
          city: s.city,
          state: s.state,
          area: s.area,
          addressLine1: s.addressLine1,
          pincode: s.pincode,
          ratingAverage: s.ratingAverage,
          ratingCount: s.ratingCount,
        },
      });
    }

    createdBranches.push({ id: branch.id, salonName: s.businessName, name: branch.name });

    for (const svc of s.services) {
      const cat = await prisma.salonServiceCategory.upsert({
        where: { name: svc.category },
        update: {},
        create: { name: svc.category, sortOrder: 1 },
      });
      const existingSvc = await prisma.salonService.findFirst({
        where: { branchId: branch.id, name: svc.name },
      });
      if (!existingSvc) {
        await prisma.salonService.create({
          data: {
            branchId: branch.id,
            categoryId: cat.id,
            name: svc.name,
            durationMinutes: svc.duration,
            standardPricePaise: svc.pricePaise,
            isMembershipEligible: svc.eligible,
          },
        });
      }
    }
  }

  // 6. Seed Complete Membership Plan Catalog
  for (const planData of PLANS) {
    await prisma.membershipPlan.upsert({
      where: { code: planData.code },
      update: {
        name: planData.name,
        description: planData.description,
        pricePaise: planData.pricePaise,
        salonAllocationPaise: planData.salonAllocationPaise,
        platformAllocationPaise: planData.platformAllocationPaise,
        includedCredits: planData.includedCredits,
      },
      create: planData,
    });
  }

  // 7. Seed One Real Active Membership for Demo Customer (idempotent)
  const basicPlan = await prisma.membershipPlan.findUniqueOrThrow({ where: { code: 'MEN_BASIC_355' } });
  const existingMem = await prisma.membership.findUnique({ where: { membershipNumber: 'TRM-KL-1001' } });
  if (!existingMem && createdBranches[0]) {
    const now = new Date();
    const endsAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const membership = await prisma.membership.create({
      data: {
        membershipNumber: 'TRM-KL-1001',
        userId: customerUser.id,
        planId: basicPlan.id,
        assignedBranchId: createdBranches[0].id,
        status: 'ACTIVE',
        pricePaise: basicPlan.pricePaise,
        salonAllocationPaise: basicPlan.salonAllocationPaise,
        platformAllocationPaise: basicPlan.platformAllocationPaise,
        includedCredits: basicPlan.includedCredits,
        startsAt: now,
        endsAt,
        nextRenewalAt: endsAt,
      },
    });
    const credit = await prisma.membershipCredit.create({
      data: {
        membershipId: membership.id,
        periodStart: now,
        periodEnd: endsAt,
        totalCredits: basicPlan.includedCredits,
      },
    });
    await prisma.creditTransaction.create({
      data: {
        membershipCreditId: credit.id,
        type: 'ALLOCATION',
        delta: basicPlan.includedCredits,
        balanceAfter: basicPlan.includedCredits,
        referenceType: 'SEED_MEMBERSHIP',
        referenceId: membership.id,
        reason: 'Kerala launch initial monthly allocation',
        actorId: adminUser.id,
      },
    });
    await prisma.paymentTransaction.create({
      data: {
        userId: customerUser.id,
        membershipId: membership.id,
        provider: 'razorpay_pilot',
        amountPaise: basicPlan.pricePaise,
        currencyCode: 'INR',
        status: 'SUCCEEDED',
        paidAt: now,
      },
    });
    await prisma.notification.upsert({
      where: { eventKey: 'seed-welcome-kl-1001' },
      update: {},
      create: {
        userId: customerUser.id,
        channel: 'IN_APP',
        eventType: 'MEMBERSHIP_ACTIVATED',
        title: 'Welcome to Trimly Kerala',
        body: `Your Basic Grooming plan (TRM-KL-1001) is active at ${createdBranches[0].salonName}.`,
        eventKey: 'seed-welcome-kl-1001',
      },
    });
  }

  console.log(`Seed complete: ${KERALA_SALONS.length} Kerala salons and ${PLANS.length} plans ready.`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
