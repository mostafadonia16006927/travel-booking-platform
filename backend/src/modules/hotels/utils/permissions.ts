import { ForbiddenException } from '@nestjs/common';
import { AuthUser, ROLE, getModeratorHotelId } from '../hotels.integration';

/**
 * Ownership rule: a hotel moderator may manage ONLY the one hotel assigned to them.
 * Admins may pass only where allowAdmin is true.
 */
export function assertCanManageHotel(user: AuthUser, hotelId: string, opts: { allowAdmin: boolean }): void {
  if (opts.allowAdmin && user.role === ROLE.ADMIN) return;
  if (user.role === ROLE.HOTEL_MODERATOR && getModeratorHotelId(user) === String(hotelId)) return;
  throw new ForbiddenException('You can only manage the hotel assigned to you');
}
