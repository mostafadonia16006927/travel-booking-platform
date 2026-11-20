import {
  IsIn,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { TRANSPORT_MODES } from '../schemas/itinerary.schema';

export class CreateItineraryTransportDto {
  @IsIn(TRANSPORT_MODES)
  mode: (typeof TRANSPORT_MODES)[number];

  @IsString()
  @MaxLength(100)
  fromCity: string;

  @IsString()
  @MaxLength(100)
  toCity: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999)
  amount: number;

  @IsString()
  @MaxLength(3)
  currency: string;
}
