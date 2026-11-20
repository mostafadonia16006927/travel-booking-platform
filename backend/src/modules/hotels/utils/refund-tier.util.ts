export interface CancellationTierLike {
  daysBeforeCheckIn: number;
  refundPercent: number;
}

/**
 * Same rule as FLT-09: use the tier with the HIGHEST threshold that does not
 * exceed the days remaining. If no tier applies the refund is 0%.
 * Example: tiers [14 -> 100%, 7 -> 50%], 10 days remaining -> 7-day tier -> 50%.
 */
export function pickRefundPercent(tiers: CancellationTierLike[], daysRemaining: number): number {
  const applicable = tiers.filter((tier) => tier.daysBeforeCheckIn <= daysRemaining);
  if (applicable.length === 0) return 0;
  return applicable.reduce((best, tier) =>
    tier.daysBeforeCheckIn > best.daysBeforeCheckIn ? tier : best,
  ).refundPercent;
}