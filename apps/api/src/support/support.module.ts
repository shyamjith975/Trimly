import { Body, Controller, Get, Module, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import type { AuthUserDto } from '@trimly/shared-types';
import { IsString, MinLength } from 'class-validator';
import { ACCESS_COOKIE_NAME, JwtAuthGuard } from '../auth/jwt.strategy';
import { PrismaService } from '../prisma/prisma.module';

class CreateTicketDto {
  @ApiProperty({ example: 'Membership' })
  @IsString()
  category: string;

  @ApiProperty({ example: 'Unable to redeem session' })
  @IsString()
  @MinLength(3)
  subject: string;

  @ApiProperty({ example: 'Salon scanner returned expired token.' })
  @IsString()
  @MinLength(3)
  description: string;
}

@ApiTags('Support')
@Controller('support')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiCookieAuth(ACCESS_COOKIE_NAME)
class SupportController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('tickets')
  @ApiOperation({ summary: 'List support tickets for the authenticated user' })
  listMyTickets(@Req() req: { user: AuthUserDto }) {
    return this.prisma.supportTicket.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('tickets')
  @ApiOperation({ summary: 'Create a new support ticket in PostgreSQL' })
  createTicket(@Body() dto: CreateTicketDto, @Req() req: { user: AuthUserDto }) {
    return this.prisma.supportTicket.create({
      data: {
        userId: req.user.id,
        category: dto.category,
        subject: dto.subject,
        description: dto.description,
      },
    });
  }
}

@Module({ controllers: [SupportController] })
export class SupportModule {}
