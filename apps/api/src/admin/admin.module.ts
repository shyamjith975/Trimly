import { Body, Controller, Get, Module, Param, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { TicketStatus, UserStatus } from '@trimly/database';
import type { AuthUserDto } from '@trimly/shared-types';
import { Permissions } from '@trimly/shared-types';
import { IsEnum } from 'class-validator';
import { ACCESS_COOKIE_NAME, JwtAuthGuard } from '../auth/jwt.strategy';
import { RequirePermissions } from '../common/decorators/rbac.decorator';
import { PermissionsGuard } from '../common/guards/rbac.guard';
import { PrismaService } from '../prisma/prisma.module';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
@ApiCookieAuth(ACCESS_COOKIE_NAME)
class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('overview')
  @RequirePermissions(Permissions.ADMIN_OVERVIEW_READ)
  @ApiOperation({ summary: 'Get core ecosystem KPIs for the Super Admin dashboard' })
  async overview() {
    const [
      totalUsers,
      totalSalons,
      approvedSalons,
      pendingSalons,
      activeMemberships,
      totalPlans,
      totalRedemptions,
      openTickets,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.salon.count(),
      this.prisma.salon.count({ where: { status: 'APPROVED' } }),
      this.prisma.salon.count({ where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } } }),
      this.prisma.membership.count({ where: { status: 'ACTIVE' } }),
      this.prisma.membershipPlan.count({ where: { isActive: true } }),
      this.prisma.redemptionTransaction.count({ where: { status: 'COMPLETED' } }),
      this.prisma.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    ]);

    return {
      totalUsers,
      totalSalons,
      approvedSalons,
      pendingSalons,
      activeMemberships,
      totalPlans,
      totalRedemptions,
      openTickets,
      generatedAt: new Date().toISOString(),
    };
  }

  @Get('users')
  @RequirePermissions(Permissions.USERS_READ)
  @ApiOperation({ summary: 'List registered users with profiles and roles' })
  async listUsers() {
    const users = await this.prisma.user.findMany({
      include: {
        profile: true,
        userRoles: { include: { role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return users.map((u) => ({
      id: u.id,
      email: u.email,
      phone: u.phone,
      status: u.status,
      fullName: u.profile?.fullName ?? u.email ?? u.phone ?? 'User',
      city: u.profile?.city ?? null,
      roles: u.userRoles.map((ur) => ur.role.code),
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
    }));
  }

  @Get('support-tickets')
  @RequirePermissions(Permissions.USERS_READ)
  @ApiOperation({ summary: 'List all support tickets (admin)' })
  listTickets() {
    return this.prisma.supportTicket.findMany({
      include: { user: { include: { profile: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Get('audit-logs')
  @RequirePermissions(Permissions.AUDIT_LOGS_READ)
  @ApiOperation({ summary: 'List recent admin activity logs' })
  listAuditLogs() {
    return this.prisma.adminActivityLog.findMany({
      include: { actor: { include: { profile: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Patch('support-tickets/:id/status')
  @RequirePermissions(Permissions.USERS_MANAGE)
  @ApiOperation({ summary: 'Update a support ticket status in PostgreSQL' })
  async updateTicketStatus(
    @Param('id') id: string,
    @Body() dto: { status: TicketStatus },
    @Req() req: { user: AuthUserDto },
  ) {
    const updated = await this.prisma.supportTicket.update({
      where: { id },
      data: { status: dto.status },
    });
    await this.prisma.adminActivityLog.create({
      data: {
        actorId: req.user.id,
        action: 'TICKET_STATUS_UPDATED',
        entityType: 'SupportTicket',
        entityId: id,
        metadata: { status: dto.status },
      },
    });
    return updated;
  }

  @Patch('users/:id/status')
  @RequirePermissions(Permissions.USERS_MANAGE)
  @ApiOperation({ summary: 'Suspend or restore a user account in PostgreSQL' })
  async updateUserStatus(
    @Param('id') id: string,
    @Body() dto: { status: UserStatus },
    @Req() req: { user: AuthUserDto },
  ) {
    const updated = await this.prisma.user.update({
      where: { id },
      data: { status: dto.status },
    });
    await this.prisma.adminActivityLog.create({
      data: {
        actorId: req.user.id,
        action: 'USER_STATUS_UPDATED',
        entityType: 'User',
        entityId: id,
        metadata: { status: dto.status },
      },
    });
    return { id: updated.id, status: updated.status };
  }

  @Get('memberships')
  @RequirePermissions(Permissions.MEMBERSHIPS_READ)
  @ApiOperation({ summary: 'List all memberships across all partner salons' })
  listMemberships() {
    return this.prisma.membership.findMany({
      include: {
        user: { include: { profile: true } },
        plan: true,
        assignedBranch: { include: { salon: true } },
        credits: { orderBy: { periodStart: 'desc' }, take: 1 },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Get('appointments')
  @RequirePermissions(Permissions.ADMIN_OVERVIEW_READ)
  @ApiOperation({ summary: 'List all appointments across the platform' })
  listAppointments() {
    return this.prisma.appointment.findMany({
      include: {
        customer: { include: { profile: true } },
        branch: { include: { salon: true } },
        services: { include: { service: true } },
      },
      orderBy: { scheduledAt: 'desc' },
      take: 100,
    });
  }

  @Get('redemptions')
  @RequirePermissions(Permissions.ADMIN_OVERVIEW_READ)
  @ApiOperation({ summary: 'List all QR redemption transactions across the platform' })
  listRedemptions() {
    return this.prisma.redemptionTransaction.findMany({
      include: {
        membership: { include: { user: { include: { profile: true } }, plan: true } },
        branch: { include: { salon: true } },
        items: { include: { service: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Get('finance')
  @RequirePermissions(Permissions.ADMIN_OVERVIEW_READ)
  @ApiOperation({ summary: 'Compute real separated financial metrics from PostgreSQL records' })
  async financeSummary() {
    const [memberships, payments, payables] = await Promise.all([
      this.prisma.membership.findMany(),
      this.prisma.paymentTransaction.findMany({ where: { status: 'SUCCEEDED' } }),
      this.prisma.salonPayable.findMany(),
    ]);

    const grossCollectionsPaise = payments.reduce((s, p) => s + p.amountPaise, 0);
    const membershipCollectionsPaise = payments
      .filter((p) => p.provider !== 'pos_walkin')
      .reduce((s, p) => s + p.amountPaise, 0);
    const posWalkInPaise = payments
      .filter((p) => p.provider === 'pos_walkin')
      .reduce((s, p) => s + p.amountPaise, 0);
    const salonAllocationPaise = memberships.reduce((s, m) => s + m.salonAllocationPaise, 0);
    const platformAllocationPaise = memberships.reduce((s, m) => s + m.platformAllocationPaise, 0);
    const pendingSalonPayablesPaise = payables
      .filter((p) => p.status === 'PENDING')
      .reduce((s, p) => s + p.amountPaise, 0);

    return {
      grossCollectionsPaise,
      membershipCollectionsPaise,
      posWalkInPaise,
      salonAllocationPaise,
      platformAllocationPaise,
      pendingSalonPayablesPaise,
      activeMembershipsCount: memberships.filter((m) => m.status === 'ACTIVE').length,
      totalTransactionsCount: payments.length,
      payablesCount: payables.length,
    };
  }
}

@Module({ controllers: [AdminController] })
export class AdminModule {}
