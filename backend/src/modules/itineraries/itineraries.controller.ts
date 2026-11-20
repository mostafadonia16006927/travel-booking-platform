import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  ParseIntPipe,
  Query,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CreateItineraryDto } from './dto/create-itinerary.dto';
import { UpdateItineraryDto } from './dto/update-itinerary.dto';
import { CreateItineraryDayDto } from './dto/create-itinerary-day.dto';
import { UpdateItineraryDayDto } from './dto/update-itinerary-day.dto';
import { ReorderItineraryDaysDto } from './dto/reorder-itinerary-days.dto';
import { CreateItineraryActivityDto } from './dto/create-itinerary-activity.dto';
import { UpdateItineraryActivityDto } from './dto/update-itinerary-activity.dto';
import { CreateItineraryBudgetDto } from './dto/create-itinerary-budget.dto';
import { UpdateItineraryBudgetDto } from './dto/update-itinerary-budget.dto';
import { CreateItineraryTransportDto } from './dto/create-itinerary-transport.dto';
import { UpdateItineraryTransportDto } from './dto/update-itinerary-transport.dto';
import { ItinerariesService } from './itineraries.service';

@ApiTags('Itineraries')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('itineraries')
export class ItinerariesController {
  constructor(private readonly itinerariesService: ItinerariesService) {}

  @Post()
  create(@CurrentUser('sub') userId: string, @Body() dto: CreateItineraryDto) {
    return this.itinerariesService.create(userId, dto);
  }

  @Get()
  findMine(@CurrentUser('sub') userId: string) {
    return this.itinerariesService.findMine(userId);
  }

  @Post(':id/clone')
  clonePublic(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
  ) {
    return this.itinerariesService.clonePublic(userId, id);
  }
  @Get(':id')
  findOne(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.itinerariesService.findOne(userId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateItineraryDto,
  ) {
    return this.itinerariesService.update(userId, id, dto);
  }

  @Patch(':id/visibility')
  updateVisibility(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Body('visibility') visibility: 'private' | 'public',
  ) {
    return this.itinerariesService.updateVisibility(userId, id, visibility);
  }

  @Delete(':id')
  remove(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.itinerariesService.remove(userId, id);
  }

  @Post(':id/days')
  addDay(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Body() dto: CreateItineraryDayDto,
  ) {
    return this.itinerariesService.addDay(userId, id, dto);
  }

  @Patch(':id/days/reorder')
  reorderDays(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Body() dto: ReorderItineraryDaysDto,
  ) {
    return this.itinerariesService.reorderDays(userId, id, dto.dayIds);
  }

  @Patch(':id/days/:dayId')
  updateDay(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Body() dto: UpdateItineraryDayDto,
  ) {
    return this.itinerariesService.updateDay(userId, id, dayId, dto);
  }

  @Delete(':id/days/:dayId')
  deleteDay(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
  ) {
    return this.itinerariesService.deleteDay(userId, id, dayId);
  }

  @Post(':id/days/:dayId/activities')
  addActivity(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Body() dto: CreateItineraryActivityDto,
  ) {
    return this.itinerariesService.addActivity(userId, id, dayId, dto);
  }

  @Patch(':id/days/:dayId/activities/:activityId')
  updateActivity(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Param('activityId') activityId: string,
    @Body() dto: UpdateItineraryActivityDto,
  ) {
    return this.itinerariesService.updateActivity(
      userId, id, dayId, activityId, dto,
    );
  }

  @Delete(':id/days/:dayId/activities/:activityId')
  deleteActivity(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Param('activityId') activityId: string,
  ) {
    return this.itinerariesService.deleteActivity(
      userId, id, dayId, activityId,
    );
  }

  @Post(':id/days/:dayId/activities/:activityId/images')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024, files: 1 },
      fileFilter: (_request, file, callback) => {
        if (!['image/jpeg', 'image/png'].includes(file.mimetype)) {
          return callback(
            new BadRequestException('Only JPG and PNG images are allowed.'),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  addActivityImage(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Param('activityId') activityId: string,
    @UploadedFile() file: any,
  ) {
    return this.itinerariesService.addActivityImage(
      userId, id, dayId, activityId, file,
    );
  }

  @Delete(':id/days/:dayId/activities/:activityId/images/:imageId')
  removeActivityImage(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Param('activityId') activityId: string,
    @Param('imageId') imageId: string,
  ) {
    return this.itinerariesService.removeActivityImage(
      userId, id, dayId, activityId, imageId,
    );
  }

  @Post(':id/days/:dayId/budgets')
  addBudget(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Body() dto: CreateItineraryBudgetDto,
  ) {
    return this.itinerariesService.addBudget(userId, id, dayId, dto);
  }

  @Patch(':id/days/:dayId/budgets/:budgetId')
  updateBudget(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Param('budgetId') budgetId: string,
    @Body() dto: UpdateItineraryBudgetDto,
  ) {
    return this.itinerariesService.updateBudget(
      userId, id, dayId, budgetId, dto,
    );
  }

  @Delete(':id/days/:dayId/budgets/:budgetId')
  deleteBudget(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Param('budgetId') budgetId: string,
  ) {
    return this.itinerariesService.deleteBudget(
      userId, id, dayId, budgetId,
    );
  }

  @Post(':id/days/:dayId/transports')
  addTransport(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Body() dto: CreateItineraryTransportDto,
  ) {
    return this.itinerariesService.addTransport(userId, id, dayId, dto);
  }

  @Patch(':id/days/:dayId/transports/:transportId')
  updateTransport(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Param('transportId') transportId: string,
    @Body() dto: UpdateItineraryTransportDto,
  ) {
    return this.itinerariesService.updateTransport(
      userId, id, dayId, transportId, dto,
    );
  }

  @Delete(':id/days/:dayId/transports/:transportId')
  deleteTransport(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Param('transportId') transportId: string,
  ) {
    return this.itinerariesService.deleteTransport(
      userId, id, dayId, transportId,
    );
  }
  @Get(':id/budget-summary')
  getBudgetSummary(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
  ) {
    return this.itinerariesService.getBudgetSummary(userId, id);
  }
  @Get(':id/days/:dayId/hotels')
  searchHotelsForDayGroup(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Param('dayId') dayId: string,
    @Query('guests', new DefaultValuePipe(1), ParseIntPipe) guests: number,
    @Query('rooms', new DefaultValuePipe(1), ParseIntPipe) rooms: number,
  ) {
    return this.itinerariesService.searchHotelsForDayGroup(
      userId,
      id,
      dayId,
      guests,
      rooms,
    );
  }

  @Post(':id/flights/search')
  searchFlightsForItinerary(
    @CurrentUser('sub') userId: string,
    @Param('id') id: string,
    @Body() body: {
      origin: string;
      tripType?: 'one_way' | 'round_trip';
      departureDate?: string;
      returnDate?: string;
      adults?: number;
      children?: number;
      infants?: number;
      cabinClass?: 'economy' | 'premium_economy' | 'business' | 'first';
    },
  ) {
    return this.itinerariesService.searchFlightsForItinerary(userId, id, body);
  }

}