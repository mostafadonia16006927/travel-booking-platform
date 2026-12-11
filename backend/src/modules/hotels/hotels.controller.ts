import { Body, Controller, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateHotelDto } from './dto/create-hotel.dto';
import { UpdatePoliciesDto } from './dto/policies.dto';
import { HotelDetailsQueryDto, RoomStatusQueryDto, SearchHotelsDto } from './dto/queries.dto';
import { UpdateHotelDto } from './dto/update-hotel.dto';
import { type AuthUser, CurrentUser, JwtAuthGuard, ROLE, Roles, RolesGuard } from './hotels.integration';
import { HotelsService } from './hotels.service';
import { ParseObjectIdPipe } from './utils/misc.util';

@ApiTags('Hotels')
@Controller('hotels')
export class HotelsController {
  constructor(private readonly hotelsService: HotelsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.ADMIN)
  @ApiOperation({ summary: 'HTL-01: Admin creates a hotel profile' })
  create(@Body() dto: CreateHotelDto) {
    return this.hotelsService.create(dto);
  }
    @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.ADMIN, ROLE.HOTEL_MODERATOR)
  @ApiOperation({ summary: 'List all hotels (Admin only)' })
  findAll() {
    return this.hotelsService.findAll();
  }

  // NOTE: 'search' must be declared BEFORE ':id', otherwise "search" would be read as an id.
  @Get('search')
  @ApiOperation({ summary: 'HTL-11, HTL-12: Search hotels with filters, sorting and pagination (public)' })
  search(@Query() query: SearchHotelsDto) {
    return this.hotelsService.search(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'HTL-02: Hotel details (public). Add checkIn+checkOut to include available rooms' })
  findOne(@Param('id', ParseObjectIdPipe) id: string, @Query() query: HotelDetailsQueryDto) {
    return this.hotelsService.findPublicById(id, query);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.HOTEL_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'HTL-01: Hotel moderator edits their own hotel profile' })
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateHotelDto, @CurrentUser() user: AuthUser) {
    return this.hotelsService.update(id, dto, user);
  }

  @Put(':id/policies')
  @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(ROLE.HOTEL_MODERATOR, ROLE.ADMIN)
  @ApiOperation({ summary: 'HTL-09, HTL-10: Set check-in/out times and cancellation tiers' })
  updatePolicies(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdatePoliciesDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.hotelsService.updatePolicies(id, dto, user);
  }

  @Get(':id/availability')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.HOTEL_MODERATOR)
  @ApiOperation({ summary: 'HTL-08: Status of each room (Available / Booked / Blocked) for a date range' })
  roomStatuses(
    @Param('id', ParseObjectIdPipe) id: string,
    @Query() query: RoomStatusQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.hotelsService.getRoomStatuses(id, query.from, query.to, user);
  }
}