import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ItinerariesService } from './itineraries.service';

@ApiTags('Public Itineraries')
@Controller('itineraries/public')
export class PublicItinerariesController {
  constructor(private readonly itinerariesService: ItinerariesService) {}

  @Get()
  findPublic() {
    return this.itinerariesService.findPublic();
  }

  @Get(':id')
  findPublicOne(@Param('id') id: string) {
    return this.itinerariesService.findPublicOne(id);
  }
}
