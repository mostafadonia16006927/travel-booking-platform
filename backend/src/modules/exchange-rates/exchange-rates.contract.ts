/**
 * Contract for M6 (Itineraries) to use for budget currency conversion (ITN-18).
 * Owner: M1 (Leader). Do not edit — PR to M1 if changes needed.
 */
export const EXCHANGE_RATES_SERVICE = Symbol('EXCHANGE_RATES_SERVICE');

export interface ExchangeRatesServiceContract {
  /**
   * Convert an amount from one currency to another.
   * Uses the latest cached rates. If today's rates aren't available,
   * falls back to the most recent cached set.
   * Throws BadRequestException if either currency is unsupported.
   */
  convert(amount: number, from: string, to: string): Promise<{
    amount: number;
    rate: number;
    rateDate: string;
  }>;

  /** Get the full rates map for a base currency. */
  getRates(base: string): Promise<{
    base: string;
    rates: Record<string, number>;
    rateDate: string;
  }>;

  /** Supported currency codes. */
  getSupportedCurrencies(): string[];
}