import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ExchangeRatesService } from './exchange-rates.service';

@ApiTags('Exchange Rates')
@ApiBearerAuth('access-token')
@Controller('exchange-rates')
@UseGuards(JwtAuthGuard)
export class ExchangeRatesController {
  constructor(private readonly rates: ExchangeRatesService) {}

  @Get()
  @ApiOperation({ summary: 'Get latest cached rates (ITN-18)' })
  getRates(@Query('base') base = 'USD') {
    return this.rates.getRates(base);
  }

  @Get('convert')
  @ApiOperation({ summary: 'Convert an amount between currencies (ITN-18)' })
  convert(
    @Query('amount') amount: string,
    @Query('from') from: string,
    @Query('to') to: string,
  ) {
    return this.rates.convert(parseFloat(amount), from, to);
  }

  @Get('currencies')
  @ApiOperation({ summary: 'List supported currencies' })
  currencies() {
    return { currencies: this.rates.getSupportedCurrencies() };
  }
}