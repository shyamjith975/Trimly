import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { AppointmentStatus, SalonStatus } from '@trimly/database';
import type { AuthUserDto } from '@trimly/shared-types';
import { Permissions } from '@trimly/shared-types';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { IsBoolean, IsEmail, IsEnum, IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { ACCESS_COOKIE_NAME, JwtAuthGuard } from '../auth/jwt.strategy';
import { RequirePermissions } from '../common/decorators/rbac.decorator';
import { PermissionsGuard } from '../common/guards/rbac.guard';
import { PrismaService } from '../prisma/prisma.module';

class UpdateSalonStatusDto {
  @ApiProperty({ enum: SalonStatus })
  @IsEnum(SalonStatus)
  status: SalonStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}

class CreatePosSaleDto {
  @ApiProperty({ example: 'Walk-in Hair Spa' })
  @IsString()
  description: string;

  @ApiProperty({ example: 45000, description: 'Amount in paise' })
  @IsInt()
  @Min(100)
  amountPaise: number;
}

class CreateSalonServiceDto {
  @ApiProperty()
  @IsUUID()
  branchId: string;

  @ApiProperty({ example: 'Deluxe Hair Spa' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Haircut & Styling' })
  @IsOptional()
  @IsString()
  categoryName?: string;

  @ApiProperty({ example: 45 })
  @IsInt()
  @Min(5)
  durationMinutes: number;

  @ApiProperty({ example: 50000 })
  @IsInt()
  @Min(100)
  standardPricePaise: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isMembershipEligible?: boolean;
}

class SellMembershipDto {
  @ApiProperty({ example: 'Walk-in Guest' })
  @IsString()
  customerName: string;

  @ApiProperty({ example: 'guest@example.com' })
  @IsEmail()
  customerEmail: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerPhone?: string;

  @ApiProperty()
  @IsUUID()
  planId: string;

  @ApiProperty()
  @IsUUID()
  branchId: string;
}

class UpdateAppointmentStatusDto {
  @ApiProperty({ enum: AppointmentStatus })
  @IsEnum(AppointmentStatus)
  status: AppointmentStatus;
}

@ApiTags('Salons & OS')
@Controller('salons')
class SalonsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'List approved partner salons and active branches' })
  listApproved(@Query('city') city?: string) {
    return this.prisma.salon.findMany({
      where: {
        status: 'APPROVED',
        ...(city
          ? {
              branches: {
                some: { city: { contains: city, mode: 'insensitive' }, status: 'APPROVED' },
              },
            }
          : {}),
      },
      include: {
        branches: {
          where: { status: 'APPROVED' },
          include: {
            services: {
              where: { isActive: true },
              include: { category: true },
              orderBy: { name: 'asc' },
            },
          },
        },
      },
      orderBy: { businessName: 'asc' },
    });
  }

  @Get('all')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(Permissions.SALONS_APPROVE)
  @ApiBearerAuth()
  @ApiCookieAuth(ACCESS_COOKIE_NAME)
  @ApiOperation({ summary: 'List all salons across statuses (admin only)' })
  listAll() {
    return this.prisma.salon.findMany({
      include: {
        branches: true,
        owner: { include: { profile: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Get('os/overview')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiCookieAuth(ACCESS_COOKIE_NAME)
  @ApiOperation({ summary: 'Get integrated Salon OS data (memberships, CRM, appointments, redemptions, payables, POS)' })
  async osOverview(@Req() req: { user: AuthUserDto }) {
    const ownedSalon = await this.prisma.salon.findFirst({
      where: { ownerUserId: req.user.id },
      include: { branches: { include: { services: { orderBy: { name: 'asc' } } } } },
    });
    const branch =
      ownedSalon?.branches[0] ??
      (await this.prisma.salonBranch.findFirst({
        where: { status: 'APPROVED' },
        include: { services: { orderBy: { name: 'asc' } } },
      }));
    if (!branch) return { branch: null, memberships: [], appointments: [], redemptions: [], payables: [], posSales: [], stats: {} };

    const [memberships, appointments, redemptions, payables, posSales, plans] = await Promise.all([
      this.prisma.membership.findMany({
        where: { assignedBranchId: branch.id },
        include: {
          user: { include: { profile: true } },
          plan: true,
          credits: { orderBy: { periodStart: 'desc' }, take: 1 },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.appointment.findMany({
        where: { branchId: branch.id },
        include: {
          customer: { include: { profile: true } },
          services: { include: { service: true } },
        },
        orderBy: { scheduledAt: 'desc' },
        take: 50,
      }),
      this.prisma.redemptionTransaction.findMany({
        where: { branchId: branch.id },
        include: {
          membership: { include: { user: { include: { profile: true } }, plan: true } },
          items: { include: { service: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.salonPayable.findMany({
        where: { branchId: branch.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.paymentTransaction.findMany({
        where: { provider: 'pos_walkin' },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.membershipPlan.findMany({
        where: { isActive: true },
        orderBy: { pricePaise: 'asc' },
      }),
    ]);

    const pendingPayablePaise = payables
      .filter((p) => p.status === 'PENDING')
      .reduce((sum, p) => sum + p.amountPaise, 0);
    const totalMembershipAllocationPaise = memberships.reduce(
      (sum, m) => sum + m.salonAllocationPaise,
      0,
    );
    const totalPosPaise = posSales.reduce((sum, s) => sum + s.amountPaise, 0);

    return {
      branch,
      plans,
      memberships,
      appointments,
      redemptions,
      payables,
      posSales,
      stats: {
        activeMembers: memberships.filter((m) => m.status === 'ACTIVE').length,
        totalMemberships: memberships.length,
        totalAppointments: appointments.length,
        totalRedemptions: redemptions.length,
        pendingPayablePaise,
        totalMembershipAllocationPaise,
        totalPosPaise,
      },
    };
  }

  @Post('os/sell-membership')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiCookieAuth(ACCESS_COOKIE_NAME)
  @ApiOperation({ summary: 'Enroll/sell a Trimly membership to a customer directly from the Salon OS desk' })
  async sellMembership(@Body() dto: SellMembershipDto, @Req() req: { user: AuthUserDto }) {
    const [plan, branch, customerRole] = await Promise.all([
      this.prisma.membershipPlan.findUnique({ where: { id: dto.planId } }),
      this.prisma.salonBranch.findUnique({ where: { id: dto.branchId }, include: { salon: true } }),
      this.prisma.role.findUnique({ where: { code: 'customer' } }),
    ]);
    if (!plan || !plan.isActive) throw new NotFoundException('Membership plan not found');
    if (!branch || branch.status !== 'APPROVED') throw new BadRequestException('Branch is not approved');
    if (!customerRole) throw new BadRequestException('Customer role missing');

    const normalizedEmail = dto.customerEmail.trim().toLowerCase();
    const now = new Date();
    const endsAt = new Date(now.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);
    const membershipNumber = `TRM-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`;

    return this.prisma.$transaction(async (tx) => {
      let customer = await tx.user.findUnique({ where: { email: normalizedEmail } });
      if (!customer) {
        customer = await tx.user.create({
          data: {
            email: normalizedEmail,
            phone: dto.customerPhone?.trim() || null,
            passwordHash: await bcrypt.hash(randomBytes(12).toString('hex'), 10),
            profile: { create: { fullName: dto.customerName.trim() } },
            userRoles: { create: { roleId: customerRole.id } },
            rewardWallet: { create: { points: 50 } },
          },
        });
      }

      const membership = await tx.membership.create({
        data: {
          membershipNumber,
          userId: customer.id,
          planId: plan.id,
          assignedBranchId: branch.id,
          status: 'ACTIVE',
          pricePaise: plan.pricePaise,
          salonAllocationPaise: plan.salonAllocationPaise,
          platformAllocationPaise: plan.platformAllocationPaise,
          currencyCode: plan.currencyCode,
          includedCredits: plan.includedCredits,
          startsAt: now,
          endsAt,
          nextRenewalAt: endsAt,
        },
        include: { plan: true, user: { include: { profile: true } } },
      });

      const credit = await tx.membershipCredit.create({
        data: {
          membershipId: membership.id,
          periodStart: now,
          periodEnd: endsAt,
          totalCredits: plan.includedCredits,
        },
      });

      await tx.creditTransaction.create({
        data: {
          membershipCreditId: credit.id,
          type: 'ALLOCATION',
          delta: plan.includedCredits,
          balanceAfter: plan.includedCredits,
          referenceType: 'SALON_DESK_SALE',
          referenceId: membership.id,
          reason: `Sold at ${branch.salon.businessName} (${branch.name})`,
          actorId: req.user.id,
        },
      });

      await tx.paymentTransaction.create({
        data: {
          userId: customer.id,
          membershipId: membership.id,
          provider: 'salon_desk',
          amountPaise: plan.pricePaise,
          currencyCode: plan.currencyCode,
          status: 'SUCCEEDED',
          paidAt: now,
        },
      });

      await tx.adminActivityLog.create({
        data: {
          actorId: req.user.id,
          action: 'MEMBERSHIP_SOLD_AT_SALON_DESK',
          entityType: 'Membership',
          entityId: membership.id,
          metadata: { planCode: plan.code, branchId: branch.id, customerEmail: normalizedEmail },
        },
      });

      return membership;
    });
  }

  @Post('services')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiCookieAuth(ACCESS_COOKIE_NAME)
  @ApiOperation({ summary: 'Add a new service to a salon branch in PostgreSQL' })
  async createService(@Body() dto: CreateSalonServiceDto) {
    const categoryName = dto.categoryName?.trim() || 'Haircut & Styling';
    const category = await this.prisma.salonServiceCategory.upsert({
      where: { name: categoryName },
      update: {},
      create: { name: categoryName, sortOrder: 10 },
    });
    return this.prisma.salonService.create({
      data: {
        branchId: dto.branchId,
        categoryId: category.id,
        name: dto.name.trim(),
        durationMinutes: dto.durationMinutes,
        standardPricePaise: dto.standardPricePaise,
        isMembershipEligible: dto.isMembershipEligible ?? true,
      },
      include: { category: true },
    });
  }

  @Patch('appointments/:id/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiCookieAuth(ACCESS_COOKIE_NAME)
  @ApiOperation({ summary: 'Update appointment status from the Salon OS' })
  updateAppointmentStatus(@Param('id') id: string, @Body() dto: UpdateAppointmentStatusDto) {
    return this.prisma.appointment.update({
      where: { id },
      data: { status: dto.status },
    });
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(Permissions.SALONS_APPROVE)
  @ApiBearerAuth()
  @ApiCookieAuth(ACCESS_COOKIE_NAME)
  @ApiOperation({ summary: 'Approve, reject, or suspend a salon with status history and audit log' })
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateSalonStatusDto,
    @Req() req: { user: AuthUserDto },
  ) {
    const existing = await this.prisma.salon.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Salon not found');

    return this.prisma.$transaction(async (tx) => {
      const salon = await tx.salon.update({
        where: { id },
        data: {
          status: dto.status,
          approvedAt: dto.status === 'APPROVED' ? new Date() : existing.approvedAt,
          suspendedAt: dto.status === 'SUSPENDED' ? new Date() : existing.suspendedAt,
        },
      });
      await tx.salonStatusHistory.create({
        data: {
          salonId: id,
          fromStatus: existing.status,
          toStatus: dto.status,
          reason: dto.reason ?? `Updated by ${req.user.fullName}`,
          actorId: req.user.id,
        },
      });
      await tx.adminActivityLog.create({
        data: {
          actorId: req.user.id,
          action: 'SALON_STATUS_UPDATED',
          entityType: 'Salon',
          entityId: id,
          metadata: { from: existing.status, to: dto.status, reason: dto.reason ?? null },
        },
      });
      return salon;
    });
  }

  @Get('pos-sales')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiCookieAuth(ACCESS_COOKIE_NAME)
  @ApiOperation({ summary: 'List walk-in POS payment transactions persisted in PostgreSQL' })
  listPosSales(@Req() req: { user: AuthUserDto }) {
    return this.prisma.paymentTransaction.findMany({
      where: { userId: req.user.id, provider: 'pos_walkin' },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  @Post('pos-sales')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiCookieAuth(ACCESS_COOKIE_NAME)
  @ApiOperation({ summary: 'Record a walk-in POS bill in PostgreSQL' })
  async createPosSale(@Body() dto: CreatePosSaleDto, @Req() req: { user: AuthUserDto }) {
    return this.prisma.paymentTransaction.create({
      data: {
        userId: req.user.id,
        provider: 'pos_walkin',
        amountPaise: dto.amountPaise,
        currencyCode: 'INR',
        status: 'SUCCEEDED',
        failureReason: dto.description,
        paidAt: new Date(),
      },
    });
  }
}

@Module({ controllers: [SalonsController] })
export class SalonsModule {}
