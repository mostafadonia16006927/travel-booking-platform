import { SetMetadata } from '@nestjs/common';

export type AppRole =
  | 'traveler'
  | 'admin'
  | 'hotel_moderator'
  | 'airline_moderator';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES_KEY, roles);