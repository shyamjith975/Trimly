import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.module';
import type {
  AuthTokensResponse,
  AuthUserDto,
  PermissionCode,
  RoleCode,
} from '@trimly/shared-types';
import { LoginDto, RegisterDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private mapUserToDto(user: {
    id: string;
    email: string | null;
    phone: string | null;
    profile: { fullName: string } | null;
    userRoles: Array<{
      role: {
        code: string;
        rolePermissions: Array<{ permission: { code: string } }>;
      };
    }>;
  }): AuthUserDto {
    const roles = user.userRoles.map((ur) => ur.role.code as RoleCode);
    const permissions = Array.from(
      new Set(
        user.userRoles.flatMap((ur) =>
          ur.role.rolePermissions.map((rp) => rp.permission.code as PermissionCode),
        ),
      ),
    );
    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      fullName: user.profile?.fullName ?? user.email ?? user.phone ?? 'Trimly User',
      roles,
      permissions,
    };
  }

  private async issueTokens(user: AuthUserDto): Promise<AuthTokensResponse> {
    const payload = { sub: user.id, email: user.email };
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_ACCESS_SECRET || 'dev-only-access-secret-change-in-prod',
      expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    });
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_REFRESH_SECRET || 'dev-only-refresh-secret-change-in-prod',
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    });

    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    await this.prisma.userSession.create({
      data: {
        userId: user.id,
        refreshTokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return { accessToken, refreshToken, user };
  }

  async register(dto: RegisterDto): Promise<AuthTokensResponse> {
    if (!dto.email && !dto.phone) {
      throw new BadRequestException('Either email or phone number is required');
    }

    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          ...(dto.email ? [{ email: dto.email.toLowerCase() }] : []),
          ...(dto.phone ? [{ phone: dto.phone }] : []),
        ],
      },
    });
    if (existing) {
      throw new ConflictException('An account with that email or phone already exists');
    }

    const customerRole = await this.prisma.role.findUnique({ where: { code: 'customer' } });
    if (!customerRole) {
      throw new BadRequestException('RBAC roles are not seeded yet');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email ? dto.email.toLowerCase() : null,
        phone: dto.phone ?? null,
        passwordHash,
        profile: { create: { fullName: dto.fullName } },
        userRoles: { create: { roleId: customerRole.id } },
        rewardWallet: { create: { points: 0 } },
      },
      include: {
        profile: true,
        userRoles: {
          include: {
            role: {
              include: { rolePermissions: { include: { permission: true } } },
            },
          },
        },
      },
    });

    return this.issueTokens(this.mapUserToDto(user));
  }

  async login(dto: LoginDto): Promise<AuthTokensResponse> {
    const normalized = dto.identifier.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: normalized }, { phone: dto.identifier.trim() }],
      },
      include: {
        profile: true,
        userRoles: {
          include: {
            role: {
              include: { rolePermissions: { include: { permission: true } } },
            },
          },
        },
      },
    });

    if (!user || !user.passwordHash || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return this.issueTokens(this.mapUserToDto(user));
  }

  async refresh(refreshToken: string): Promise<AuthTokensResponse> {
    let payload: { sub: string };
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET || 'dev-only-refresh-secret-change-in-prod',
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const sessions = await this.prisma.userSession.findMany({
      where: { userId: payload.sub, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    let matchedSessionId: string | null = null;
    for (const s of sessions) {
      if (await bcrypt.compare(refreshToken, s.refreshTokenHash)) {
        matchedSessionId = s.id;
        break;
      }
    }
    if (!matchedSessionId) {
      throw new UnauthorizedException('Refresh session has been revoked');
    }

    await this.prisma.userSession.update({
      where: { id: matchedSessionId },
      data: { revokedAt: new Date() },
    });

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: payload.sub },
      include: {
        profile: true,
        userRoles: {
          include: {
            role: {
              include: { rolePermissions: { include: { permission: true } } },
            },
          },
        },
      },
    });

    return this.issueTokens(this.mapUserToDto(user));
  }

  async logout(userId: string) {
    await this.prisma.userSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }
}
