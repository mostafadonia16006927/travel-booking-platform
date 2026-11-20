/**
 * HOTELS <-> LEADER'S SHARED CODE
 *
 * The hotels module imports every login/role helper from THIS file only.
 * It is already adapted to the leader's real code:
 *   - guards/decorators live in src/common/
 *   - the logged-in user is the JWT payload (src/common/types/jwt-payload.type.ts):
 *       sub        = user id
 *       role       = 'traveler' | 'admin' | 'hotel_moderator' | 'airline_moderator'
 *       providerId = the hotel id a hotel moderator is assigned to
 */
import { JwtPayload } from '../../common/types/jwt-payload.type';

export { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
export { RolesGuard } from '../../common/guards/roles.guard';
export { Roles } from '../../common/decorators/roles.decorator';
export { CurrentUser } from '../../common/decorators/current-user.decorator';

/** Exactly the role names used by the leader's AppRole type. */
export const ROLE = {
  USER: 'traveler',
  ADMIN: 'admin',
  HOTEL_MODERATOR: 'hotel_moderator',
} as const;

/** The logged-in user as attached to the request by the leader's JWT strategy. */
export type AuthUser = JwtPayload;

export function getUserId(user: AuthUser): string {
  return String(user.sub);
}

/** The id of the one hotel a hotel moderator is assigned to (JWT field providerId). */
export function getModeratorHotelId(user: AuthUser): string | undefined {
  return user.providerId ? String(user.providerId) : undefined;
}