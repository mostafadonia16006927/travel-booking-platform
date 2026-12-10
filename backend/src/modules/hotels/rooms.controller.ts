import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AvailabilityService } from './availability.service';
import { CreateAvailabilityDto, UpdateAvailabilityDto } from './dto/availability.dto';
import { CreateRoomDto } from './dto/create-room.dto';
import { AvailableRoomsQueryDto } from './dto/queries.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { type AuthUser, CurrentUser, JwtAuthGuard, ROLE, Roles, RolesGuard } from './hotels.integration';
import { RoomsService } from './rooms.service';
import { parseStay } from './utils/date.util';
import { ParseObjectIdPipe } from './utils/misc.util';

@ApiTags('Hotel Rooms')
@Controller('hotels/:id/rooms')
export class RoomsController {
  constructor(
    private readonly roomsService: RoomsService,
    private readonly availabilityService: AvailabilityService,
  ) {}

  // 'available' is declared first so it is never confused with a :roomId.
  @Get('available')
  @ApiOperation({ summary: 'HTL-15: Rooms free for the given dates with price per night and total stay price (public)' })
  available(@Param('id', ParseObjectIdPipe) id: string, @Query() query: AvailableRoomsQueryDto) {
    const stay = parseStay(query.checkIn, query.checkOut);
    return this.availabilityService.listFreeRooms(id, stay.checkIn, stay.checkOut);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(ROLE.HOTEL_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'List all rooms of my hotel (moderator)' })
  list(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.roomsService.list(id, user);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.HOTEL_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'HTL-03: Add a room' })
  create(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: CreateRoomDto, @CurrentUser() user: AuthUser) {
    return this.roomsService.create(id, dto, user);
  }

  @Patch(':roomId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.HOTEL_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'HTL-05, HTL-06: Edit a room (beds, occupancy, price) or deactivate it (isActive=false)' })
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('roomId', ParseObjectIdPipe) roomId: string,
    @Body() dto: UpdateRoomDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roomsService.update(id, roomId, dto, user);
  }

  @Delete(':roomId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.HOTEL_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'HTL-06: Delete a room (only if it was never reserved)' })
  remove(
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('roomId', ParseObjectIdPipe) roomId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roomsService.remove(id, roomId, user);
  }

  @Post(':roomId/availability')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.HOTEL_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'HTL-04: Define a bookable date range for a room (ranges must not overlap)' })
  addAvailability(
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('roomId', ParseObjectIdPipe) roomId: string,
    @Body() dto: CreateAvailabilityDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.availabilityService.addAvailability(id, roomId, dto, user);
  }

  @Patch(':roomId/availability')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.HOTEL_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'HTL-05, HTL-06: Block / unblock dates or remove a bookable range' })
  updateAvailability(
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('roomId', ParseObjectIdPipe) roomId: string,
    @Body() dto: UpdateAvailabilityDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.availabilityService.updateAvailability(id, roomId, dto, user);
  }
}