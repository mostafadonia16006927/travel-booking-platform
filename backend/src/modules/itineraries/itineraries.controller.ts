import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CreateItineraryDto } from './dto/create-itinerary.dto';
import { UpdateItineraryDto } from './dto/update-itinerary.dto';
import { CreateItineraryDayDto } from './dto/create-itinerary-day.dto';
import { UpdateItineraryDayDto } from './dto/update-itinerary-day.dto';
import { ReorderItineraryDaysDto } from './dto/reorder-itinerary-days.dto';
import { CreateItineraryActivityDto } from './dto/create-itinerary-activity.dto';
import { UpdateItineraryActivityDto } from './dto/update-itinerary-activity.dto';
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
      userId,
      id,
      dayId,
      activityId,
      dto,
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
      userId,
      id,
      dayId,
      activityId,
    );
  }
}
