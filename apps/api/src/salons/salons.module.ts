import { Body, Controller, Get, Module, NotFoundException, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { SalonStatus } from '@trimly/database';
import type { AuthUserDto } from '@trimly/shared-types';
import { Permissions } from '@trimly/shared-types';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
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

@ApiTags('Salons')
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

    const updated = await this.prisma.$transaction(async (tx) => {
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

    return updated;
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
