import { PartialType } from '@nestjs/swagger';
import { CreateItineraryTransportDto } from './create-itinerary-transport.dto';

export class UpdateItineraryTransportDto extends PartialType(
  CreateItineraryTransportDto,
) {}
