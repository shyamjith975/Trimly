import { Body, Controller, Get, Module, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import type { AuthUserDto } from '@trimly/shared-types';
import { IsOptional, IsString } from 'class-validator';
import { ACCESS_COOKIE_NAME, JwtAuthGuard } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.module';

class UpdateProfileDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  preferredLanguage?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;
}

class AiConsentDto {
  @ApiProperty({ example: '1.0' })
  @IsString()
  version: string;
}

class DeletionRequestDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;
}

@ApiTags('Account')
@Controller('account')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiCookieAuth(ACCESS_COOKIE_NAME)
class AccountController {
  constructor(private readonly prisma: PrismaService) {}

  @Patch('profile')
  @ApiOperation({ summary: 'Update user profile preferences in PostgreSQL' })
  updateProfile(@Body() dto: UpdateProfileDto, @Req() req: { user: AuthUserDto }) {
    return this.prisma.userProfile.update({
      where: { userId: req.user.id },
      data: {
        ...(dto.preferredLanguage ? { preferredLanguage: dto.preferredLanguage } : {}),
        ...(dto.city ? { city: dto.city } : {}),
      },
    });
  }

  @Post('ai-consent')
  @ApiOperation({ summary: 'Record AI Style Studio consent in PostgreSQL' })
  grantAiConsent(@Body() dto: AiConsentDto, @Req() req: { user: AuthUserDto }) {
    return this.prisma.aiConsentRecord.create({
      data: {
        userId: req.user.id,
        version: dto.version,
      },
    });
  }

  @Post('deletion-request')
  @ApiOperation({ summary: 'Submit a DPDP account deletion request in PostgreSQL' })
  requestDeletion(@Body() dto: DeletionRequestDto, @Req() req: { user: AuthUserDto }) {
    return this.prisma.dataDeletionRequest.create({
      data: {
        userId: req.user.id,
        reason: dto.reason ?? 'User requested account deletion',
      },
    });
  }

  @Get('payments')
  @ApiOperation({ summary: 'List payment transactions for the authenticated user' })
  listPayments(@Req() req: { user: AuthUserDto }) {
    return this.prisma.paymentTransaction.findMany({
      where: { userId: req.user.id },
      include: { membership: { include: { plan: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}

@Module({ controllers: [AccountController] })
export class AccountModule {}
