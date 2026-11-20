import {
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  ExchangeRate,
  ExchangeRateDocument,
} from './schemas/exchange-rate.schema';
import { ExchangeRatesServiceContract } from './exchange-rates.contract';

const SUPPORTED = ['USD', 'EGP', 'EUR', 'GBP', 'SAR', 'AED'];
const BASE = 'USD';

@Injectable()
export class ExchangeRatesService implements ExchangeRatesServiceContract {
  private readonly logger = new Logger(ExchangeRatesService.name);

  constructor(
    @InjectModel(ExchangeRate.name)
    private rateModel: Model<ExchangeRateDocument>,
    private config: ConfigService,
  ) {}

  // ─── Daily fetch at 00:05 ───
  @Cron('0 5 0 * * *')
  async scheduledFetch() {
    await this.fetchLatestRates();
  }

  // Also run once on startup if today's rates are missing
  async onModuleInit() {
    const today = this.todayKey();
    const exists = await this.rateModel.findOne({ rateDate: today }).exec();
    if (!exists) {
      this.logger.log('No rates for today — fetching on startup');
      await this.fetchLatestRates();
    }
  }

  private todayKey(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private async fetchLatestRates(): Promise<void> {
    const today = this.todayKey();
    const apiKey = this.config.get<string>('FXRATES_API_KEY');

    // Try FXRatesAPI first
    if (apiKey && apiKey !== 'placeholder') {
      try {
        const url = `https://api.fxratesapi.com/latest?base=${BASE}&currencies=${SUPPORTED.join(',')}&api_key=${apiKey}`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          await this.saveRates(today, data.rates);
          this.logger.log(`Fetched rates from FXRatesAPI for ${today}`);
          return;
        }
      } catch (err) {
        this.logger.warn(`FXRatesAPI failed: ${err}`);
      }
    }

    // Fallback: open.er-api.com (free, no key needed)
    try {
      const res = await fetch(`https://open.er-api.com/v6/latest/${BASE}`);
      if (res.ok) {
        const data = await res.json();
        const filtered: Record<string, number> = {};
        for (const c of SUPPORTED) {
          if (data.rates[c] != null) filtered[c] = data.rates[c];
        }
        await this.saveRates(today, filtered);
        this.logger.log(`Fetched rates from fallback for ${today}`);
        return;
      }
    } catch (err) {
      this.logger.error(`Fallback API failed: ${err}`);
    }

    // Last resort: keep whatever is cached — do nothing
    this.logger.warn('All rate sources failed — using last cached rates');
  }

  private async saveRates(rateDate: string, rates: Record<string, number>) {
    await this.rateModel.findOneAndUpdate(
      { rateDate },
      { base: BASE, rates, fetchedAt: new Date(), rateDate },
      { upsert: true, new: true },
    );
  }

  // ─── Contract methods ───

  async getRates(base: string): Promise<{
    base: string;
    rates: Record<string, number>;
    rateDate: string;
  }> {
    const doc = await this.rateModel
      .findOne()
      .sort({ rateDate: -1 })
      .exec();
    if (!doc) {
      throw new BadRequestException('No exchange rates available yet');
    }
    // We store everything with base USD. Convert if a different base is needed.
    if (base === BASE) {
      return { base, rates: doc.rates, rateDate: doc.rateDate };
    }
    const baseRate = doc.rates[base];
    if (!baseRate) throw new BadRequestException(`Unsupported currency: ${base}`);
    const converted: Record<string, number> = {};
    for (const [code, rate] of Object.entries(doc.rates)) {
      converted[code] = rate / baseRate;
    }
    return { base, rates: converted, rateDate: doc.rateDate };
  }

  async convert(amount: number, from: string, to: string) {
    const fromCode = from.toUpperCase();
    const toCode = to.toUpperCase();
    if (!SUPPORTED.includes(fromCode) || !SUPPORTED.includes(toCode)) {
      throw new BadRequestException(
        `Unsupported currency. Supported: ${SUPPORTED.join(', ')}`,
      );
    }
    const doc = await this.rateModel.findOne().sort({ rateDate: -1 }).exec();
    if (!doc) throw new BadRequestException('No exchange rates available yet');

    const fromRate = doc.rates[fromCode];
    const toRate = doc.rates[toCode];
    if (!fromRate || !toRate) {
      throw new BadRequestException(`Rate missing for ${fromCode} or ${toCode}`);
    }
    const rate = toRate / fromRate;
    return {
      amount: Math.round(amount * rate * 100) / 100,
      rate,
      rateDate: doc.rateDate,
    };
  }

  getSupportedCurrencies(): string[] {
    return [...SUPPORTED];
  }
}