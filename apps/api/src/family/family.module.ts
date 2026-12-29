import { Body, Controller, Delete, Get, Module, NotFoundException, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import type { AuthUserDto } from '@trimly/shared-types';
import { IsBoolean, IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { ACCESS_COOKIE_NAME, JwtAuthGuard } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.module';

class AddFamilyMemberDto {
  @ApiProperty({ example: 'Riya Sharma' })
  @IsString()
  @MinLength(2)
  fullName: string;

  @ApiProperty({ example: 'Spouse' })
  @IsString()
  relation: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isChild?: boolean;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsInt()
  @Min(0)
  allocatedCredits?: number;
}

@ApiTags('Family')
@Controller('family')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiCookieAuth(ACCESS_COOKIE_NAME)
class FamilyController {
  constructor(private readonly prisma: PrismaService) {}

  private async getOrCreateAccount(user: AuthUserDto) {
    let account = await this.prisma.familyAccount.findFirst({ where: { ownerUserId: user.id } });
    if (!account) {
      account = await this.prisma.familyAccount.create({
        data: { ownerUserId: user.id, name: `${user.fullName}'s Family` },
      });
    }
    return account;
  }

  @Get('members')
  @ApiOperation({ summary: 'List family members for the authenticated primary account holder' })
  async list(@Req() req: { user: AuthUserDto }) {
    const account = await this.getOrCreateAccount(req.user);
    return this.prisma.familyMember.findMany({
      where: { familyAccountId: account.id },
      orderBy: { createdAt: 'asc' },
    });
  }

  @Post('members')
  @ApiOperation({ summary: 'Add a family member or child profile in PostgreSQL' })
  async add(@Body() dto: AddFamilyMemberDto, @Req() req: { user: AuthUserDto }) {
    const account = await this.getOrCreateAccount(req.user);
    return this.prisma.familyMember.create({
      data: {
        familyAccountId: account.id,
        fullName: dto.fullName.trim(),
        relation: dto.relation,
        isChild: dto.isChild ?? dto.relation === 'Child',
        allocatedCredits: dto.allocatedCredits ?? 1,
      },
    });
  }

  @Delete('members/:id')
  @ApiOperation({ summary: 'Remove a family member owned by the current user' })
  async remove(@Param('id') id: string, @Req() req: { user: AuthUserDto }) {
    const account = await this.getOrCreateAccount(req.user);
    const existing = await this.prisma.familyMember.findFirst({
      where: { id, familyAccountId: account.id },
    });
    if (!existing) throw new NotFoundException('Family member not found');
    await this.prisma.familyMember.delete({ where: { id } });
    return { success: true };
  }
}

@Module({ controllers: [FamilyController] })
export class FamilyModule {}
