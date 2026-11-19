import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { BUDGET_CATEGORIES } from '../schemas/itinerary.schema';

export class CreateItineraryBudgetDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsIn(BUDGET_CATEGORIES)
  category: (typeof BUDGET_CATEGORIES)[number];

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999)
  amount: number;

  @IsString()
  @MaxLength(3)
  currency: string;
}
