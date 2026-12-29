import { Body, Controller, Get, Module, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { BillingInterval, MembershipCategory } from '@trimly/database';
import { Permissions } from '@trimly/shared-types';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt.strategy';
import { RequirePermissions } from '../common/decorators/rbac.decorator';
import { PermissionsGuard } from '../common/guards/rbac.guard';
import { PrismaService } from '../prisma/prisma.module';

class CreatePlanDto {
  @ApiProperty({ example: 'MEN_MONTHLY_PLUS' })
  @IsString()
  code: string;

  @ApiProperty({ example: "Men's Plus Monthly" })
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: MembershipCategory })
  @IsEnum(MembershipCategory)
  category: MembershipCategory;

  @ApiProperty({ enum: BillingInterval })
  @IsEnum(BillingInterval)
  billingInterval: BillingInterval;

  @ApiProperty({ example: 30 })
  @IsInt()
  @Min(1)
  durationDays: number;

  @ApiProperty({ example: 35500, description: 'Price in minor units (paise)' })
  @IsInt()
  @Min(100)
  pricePaise: number;

  @ApiProperty({ example: 30000, description: 'Salon allocation in paise' })
  @IsInt()
  @Min(0)
  salonAllocationPaise: number;

  @ApiProperty({ example: 5500, description: 'Platform allocation in paise' })
  @IsInt()
  @Min(0)
  platformAllocationPaise: number;

  @ApiProperty({ example: 2 })
  @IsInt()
  @Min(1)
  includedCredits: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxCarryForwardCredits?: number;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxFamilyMembers?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isSharedPool?: boolean;
}

@ApiTags('Membership Plans')
@Controller('plans')
class PlansController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'List active configurable membership plans' })
  listActive() {
    return this.prisma.membershipPlan.findMany({
      where: { isActive: true },
      orderBy: { pricePaise: 'asc' },
    });
  }

  @Post()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(Permissions.PLANS_MANAGE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a configurable membership plan (admin only)' })
  create(@Body() dto: CreatePlanDto) {
    return this.prisma.membershipPlan.create({
      data: {
        ...dto,
        currencyCode: 'INR',
      },
    });
  }
}

@Module({ controllers: [PlansController] })
export class PlansModule {}
