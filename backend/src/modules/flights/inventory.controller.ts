import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { HoldInventoryDto } from './dto/flight.dto';
import { CurrentUser, JwtAuthGuard, ROLE, Roles, RolesGuard } from './flights.integration';
import { FlightInventoryService } from './flight-inventory.service';
import type { AuthUser } from './flights.integration';
@ApiBearerAuth('access-token')

@ApiTags('Flight inventory')
@Controller('flights/inventory/holds')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ROLE.USER)
export class InventoryController {
  constructor(private readonly inventory: FlightInventoryService) {}

  @Post()
  @ApiOperation({ summary: 'FLT-22: Atomically hold flight seats for 15 minutes' })
  hold(@Body() dto: HoldInventoryDto, @CurrentUser() user: AuthUser) { return this.inventory.hold(dto.cabinId, dto.quantity, user.sub); }

  @Get(':holdId')
  @ApiOperation({ summary: 'FLT-22: View an owned inventory hold' })
  get(@Param('holdId') holdId: string, @CurrentUser() user: AuthUser) { return this.inventory.getHold(holdId, user.sub); }

  @Post(':holdId/confirm')
  @ApiOperation({ summary: 'FLT-22: Confirm held inventory after verified payment' })
  confirm(@Param('holdId') holdId: string, @CurrentUser() user: AuthUser) { return this.inventory.confirm(holdId, user.sub); }

  @Post(':holdId/release')
  @ApiOperation({ summary: 'FLT-22: Release an owned hold after cancellation or failed payment' })
  release(@Param('holdId') holdId: string, @CurrentUser() user: AuthUser) { return this.inventory.release(holdId, user.sub); }
}
