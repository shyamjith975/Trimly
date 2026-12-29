import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Module,
  NotFoundException,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import type { AuthUserDto } from '@trimly/shared-types';
import { IsDateString, IsOptional, IsString, IsUUID } from 'class-validator';
import { createHash, randomBytes } from 'node:crypto';
import { ACCESS_COOKIE_NAME, JwtAuthGuard } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.module';

class SubscribeDto {
  @ApiProperty()
  @IsUUID()
  planId: string;

  @ApiProperty()
  @IsUUID()
  branchId: string;
}

class CreateAppointmentDto {
  @ApiProperty()
  @IsUUID()
  branchId: string;

  @ApiProperty()
  @IsUUID()
  serviceId: string;

  @ApiProperty()
  @IsDateString()
  scheduledAt: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

class IssueTokenDto {
  @ApiProperty()
  @IsUUID()
  membershipId: string;
}

class VerifyRedemptionDto {
  @ApiProperty()
  @IsString()
  token: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  serviceId?: string;
}

@ApiTags('Memberships & Bookings')
@Controller()
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiCookieAuth(ACCESS_COOKIE_NAME)
class MembershipsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('memberships/me')
  @ApiOperation({ summary: 'Get authenticated customer memberships with credits and branch' })
  myMemberships(@Req() req: { user: AuthUserDto }) {
    return this.prisma.membership.findMany({
      where: { userId: req.user.id },
      include: {
        plan: true,
        assignedBranch: { include: { salon: true } },
        credits: {
          orderBy: { periodStart: 'desc' },
          take: 1,
          include: { transactions: { orderBy: { createdAt: 'desc' }, take: 10 } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('memberships/subscribe')
  @ApiOperation({ summary: 'Create a membership with snapshotted plan pricing, credits, and mock dev payment record' })
  async subscribe(@Body() dto: SubscribeDto, @Req() req: { user: AuthUserDto }) {
    const [plan, branch] = await Promise.all([
      this.prisma.membershipPlan.findUnique({ where: { id: dto.planId } }),
      this.prisma.salonBranch.findUnique({ where: { id: dto.branchId }, include: { salon: true } }),
    ]);
    if (!plan || !plan.isActive) throw new NotFoundException('Membership plan not found or inactive');
    if (!branch || branch.status !== 'APPROVED') throw new BadRequestException('Selected salon branch is not approved');

    const now = new Date();
    const endsAt = new Date(now.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);
    const membershipNumber = `TRM-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`;

    return this.prisma.$transaction(async (tx) => {
      const membership = await tx.membership.create({
        data: {
          membershipNumber,
          userId: req.user.id,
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
          referenceType: 'MEMBERSHIP',
          referenceId: membership.id,
          reason: `Initial allocation for ${plan.name}`,
          actorId: req.user.id,
        },
      });

      await tx.paymentTransaction.create({
        data: {
          userId: req.user.id,
          membershipId: membership.id,
          provider: process.env.PAYMENT_PROVIDER || 'mock',
          amountPaise: plan.pricePaise,
          currencyCode: plan.currencyCode,
          status: 'SUCCEEDED',
          paidAt: now,
        },
      });

      await tx.notification.create({
        data: {
          userId: req.user.id,
          channel: 'IN_APP',
          eventType: 'MEMBERSHIP_ACTIVATED',
          title: 'Membership Activated',
          body: `${plan.name} is active at ${branch.salon.businessName} (${branch.name}).`,
          eventKey: `membership-activated-${membership.id}`,
        },
      });

      return membership;
    });
  }

  @Get('appointments/me')
  @ApiOperation({ summary: 'List appointments for the authenticated customer' })
  myAppointments(@Req() req: { user: AuthUserDto }) {
    return this.prisma.appointment.findMany({
      where: { customerId: req.user.id },
      include: {
        branch: { include: { salon: true } },
        services: { include: { service: true } },
      },
      orderBy: { scheduledAt: 'desc' },
    });
  }

  @Post('appointments')
  @ApiOperation({ summary: 'Book an appointment in PostgreSQL' })
  async createAppointment(@Body() dto: CreateAppointmentDto, @Req() req: { user: AuthUserDto }) {
    const service = await this.prisma.salonService.findUnique({ where: { id: dto.serviceId } });
    if (!service) throw new NotFoundException('Service not found');

    const start = new Date(dto.scheduledAt);
    const end = new Date(start.getTime() + service.durationMinutes * 60 * 1000);

    const activeMembership = await this.prisma.membership.findFirst({
      where: { userId: req.user.id, assignedBranchId: dto.branchId, status: 'ACTIVE' },
    });

    return this.prisma.appointment.create({
      data: {
        customerId: req.user.id,
        branchId: dto.branchId,
        membershipId: activeMembership?.id ?? null,
        scheduledAt: start,
        endsAt: end,
        status: 'CONFIRMED',
        notes: dto.notes ?? null,
        services: {
          create: {
            salonServiceId: service.id,
            usesMembershipCredit: Boolean(activeMembership && service.isMembershipEligible),
            pricePaise: activeMembership && service.isMembershipEligible ? 0 : service.standardPricePaise,
          },
        },
      },
      include: {
        branch: { include: { salon: true } },
        services: { include: { service: true } },
      },
    });
  }

  @Post('redemptions/token')
  @ApiOperation({ summary: 'Issue a short-lived hashed QR verification token for a membership' })
  async issueQrToken(@Body() dto: IssueTokenDto, @Req() req: { user: AuthUserDto }) {
    const membership = await this.prisma.membership.findFirst({
      where: { id: dto.membershipId, userId: req.user.id, status: 'ACTIVE' },
    });
    if (!membership) throw new NotFoundException('Active membership not found');

    const rawToken = `TRM-${randomBytes(6).toString('hex').toUpperCase()}`;
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await this.prisma.redemptionVerificationToken.create({
      data: {
        membershipId: membership.id,
        tokenHash,
        expiresAt,
      },
    });

    return { token: rawToken, expiresAt };
  }

  @Post('redemptions/verify')
  @ApiOperation({ summary: 'Server-verify QR token and execute idempotent credit redemption in PostgreSQL' })
  async verifyAndRedeem(@Body() dto: VerifyRedemptionDto, @Req() req: { user: AuthUserDto }) {
    const tokenHash = createHash('sha256').update(dto.token.trim()).digest('hex');
    const record = await this.prisma.redemptionVerificationToken.findUnique({
      where: { tokenHash },
      include: {
        membership: {
          include: {
            assignedBranch: { include: { salon: true } },
            credits: { orderBy: { periodStart: 'desc' }, take: 1 },
          },
        },
      },
    });

    if (!record) throw new NotFoundException('Invalid QR token');
    if (record.revokedAt) throw new BadRequestException('QR token has been revoked');
    if (record.usedAt) throw new ConflictException('Duplicate redemption blocked: token already used');
    if (record.expiresAt.getTime() < Date.now()) throw new BadRequestException('QR token has expired');
    if (record.membership.status !== 'ACTIVE') throw new BadRequestException('Membership is not active');

    const credit = record.membership.credits[0];
    const remaining = credit ? credit.totalCredits - credit.usedCredits - credit.reservedCredits - credit.expiredCredits : 0;
    if (!credit || remaining < 1) throw new BadRequestException('Insufficient membership credits');

    const staff = await this.prisma.salonStaff.findFirst({ where: { branchId: record.membership.assignedBranchId } });
    const service = dto.serviceId
      ? await this.prisma.salonService.findUnique({ where: { id: dto.serviceId } })
      : await this.prisma.salonService.findFirst({ where: { branchId: record.membership.assignedBranchId } });

    return this.prisma.$transaction(async (tx) => {
      await tx.redemptionVerificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });

      const updatedCredit = await tx.membershipCredit.update({
        where: { id: credit.id },
        data: { usedCredits: { increment: 1 } },
      });

      await tx.creditTransaction.create({
        data: {
          membershipCreditId: credit.id,
          type: 'REDEMPTION',
          delta: -1,
          balanceAfter: updatedCredit.totalCredits - updatedCredit.usedCredits,
          referenceType: 'REDEMPTION',
          reason: `Redeemed ${service?.name ?? 'Grooming session'}`,
          actorId: req.user.id,
        },
      });

      let redemptionCode = `RED-${Date.now().toString(36).toUpperCase()}`;
      let verifiedByStaffId = staff?.id;
      if (!verifiedByStaffId) {
        const createdStaff = await tx.salonStaff.create({
          data: {
            branchId: record.membership.assignedBranchId,
            userId: req.user.id,
            roleTitle: req.user.roles[0] ?? 'salon_owner',
          },
        });
        verifiedByStaffId = createdStaff.id;
      }

      const redemption = await tx.redemptionTransaction.create({
        data: {
          redemptionCode,
          idempotencyKey: record.id,
          membershipId: record.membership.id,
          branchId: record.membership.assignedBranchId,
          verifiedByStaffId,
          creditsDeducted: 1,
          status: 'COMPLETED',
          verificationMethod: 'QR',
          ...(service ? { items: { create: { salonServiceId: service.id, creditsUsed: 1 } } } : {}),
        },
      });

      const perCreditPaise = Math.round(
        record.membership.salonAllocationPaise / Math.max(1, record.membership.includedCredits),
      );
      await tx.salonPayable.create({
        data: {
          branchId: record.membership.assignedBranchId,
          amountPaise: perCreditPaise,
          sourceType: 'REDEMPTION',
          sourceId: redemption.id,
          status: 'PENDING',
        },
      });

      return {
        redemptionCode: redemption.redemptionCode,
        membershipNumber: record.membership.membershipNumber,
        branch: record.membership.assignedBranch.name,
        remainingCredits: updatedCredit.totalCredits - updatedCredit.usedCredits,
        salonPayableAddedPaise: perCreditPaise,
      };
    });
  }
}

@Module({ controllers: [MembershipsController] })
export class MembershipsModule {}
