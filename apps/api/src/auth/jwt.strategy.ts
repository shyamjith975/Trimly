import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard, PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.module';
import type { AuthUserDto, PermissionCode, RoleCode } from '@trimly/shared-types';

export const ACCESS_COOKIE_NAME = 'trimly_access_token';
export const REFRESH_COOKIE_NAME = 'trimly_refresh_token';

interface JwtPayload {
  sub: string;
  email: string | null;
}

function cookieExtractor(req: Request): string | null {
  if (req && req.cookies && typeof req.cookies[ACCESS_COOKIE_NAME] === 'string') {
    return req.cookies[ACCESS_COOKIE_NAME];
  }
  return null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        cookieExtractor,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_ACCESS_SECRET || 'dev-only-access-secret-change-in-prod',
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUserDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        profile: true,
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Account is inactive or not found');
    }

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
}

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
