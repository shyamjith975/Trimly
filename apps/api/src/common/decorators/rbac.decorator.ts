import { SetMetadata } from '@nestjs/common';
import type { PermissionCode, RoleCode } from '@trimly/shared-types';

export const ROLES_KEY = 'trimly_roles';
export const PERMISSIONS_KEY = 'trimly_permissions';

export const Roles = (...roles: RoleCode[]) => SetMetadata(ROLES_KEY, roles);
export const RequirePermissions = (...permissions: PermissionCode[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
