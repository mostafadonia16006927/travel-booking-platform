import { PartialType } from '@nestjs/swagger';
import { CreateHotelDto } from './create-hotel.dto';

/** Every field of CreateHotelDto, all optional. */
export class UpdateHotelDto extends PartialType(CreateHotelDto) {}