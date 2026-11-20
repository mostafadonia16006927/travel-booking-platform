import { ForbiddenException } from '@nestjs/common';
import { JwtPayload } from '../../common/types/jwt-payload.type';

export { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
export { RolesGuard } from '../../common/guards/roles.guard';
export { Roles } from '../../common/decorators/roles.decorator';
export { CurrentUser } from '../../common/decorators/current-user.decorator';

export const ROLE = {
  USER: 'traveler',
  ADMIN: 'admin',
  AIRLINE_MODERATOR: 'airline_moderator',
} as const;
export type AuthUser = JwtPayload;

export function assertCanManageAirline(user: AuthUser, airlineId: string, allowAdmin = true) {
  if (allowAdmin && user.role === ROLE.ADMIN) return;
  if (user.role !== ROLE.AIRLINE_MODERATOR || String(user.providerId ?? '') !== airlineId) {
    throw new ForbiddenException('You can manage only your assigned airline');
  }
}
