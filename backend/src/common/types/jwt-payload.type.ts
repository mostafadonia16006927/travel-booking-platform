export interface JwtPayload {
  sub: string;          // user id
  email: string;
  role: 'traveler' | 'admin' | 'hotel_moderator' | 'airline_moderator';
  // Which provider this moderator is assigned to (hotel id or airline id).
  // null for travelers and admins.
  providerId: string | null;
  // true if the account must change password on next login (ACC-07a, ACC-13)
  mustChangePassword: boolean;
  // jwt standard claims
  iat?: number;
  exp?: number;
}