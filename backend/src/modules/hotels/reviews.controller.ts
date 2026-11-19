import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PageQueryDto } from './dto/queries.dto';
import { CreateReviewDto, UpdateReviewDto } from './dto/review.dto';
import { type AuthUser, CurrentUser, JwtAuthGuard, ROLE, Roles, RolesGuard } from './hotels.integration';
import { ReviewsService } from './reviews.service';
import { ParseObjectIdPipe } from './utils/misc.util';

@ApiTags('Hotel Reviews')
@Controller()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post('hotel-bookings/:id/review')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.USER)
  @ApiOperation({ summary: 'HTL-23: Rate/review a Completed reservation (one per reservation)' })
  create(@Param('id', ParseObjectIdPipe) bookingId: string, @Body() dto: CreateReviewDto, @CurrentUser() user: AuthUser) {
    return this.reviewsService.create(bookingId, user, dto);
  }

  @Patch('reviews/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.USER)
  @ApiOperation({ summary: 'HTL-23: Edit my review' })
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateReviewDto, @CurrentUser() user: AuthUser) {
    return this.reviewsService.update(id, user, dto);
  }

  @Delete('reviews/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLE.USER)
  @ApiOperation({ summary: 'HTL-23: Delete my review' })
  remove(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.reviewsService.remove(id, user);
  }

  @Get('hotels/:id/reviews')
  @ApiOperation({ summary: 'HTL-24: Average rating, rating count and reviews (newest first, paginated) (public)' })
  list(@Param('id', ParseObjectIdPipe) id: string, @Query() query: PageQueryDto) {
    return this.reviewsService.listForHotel(id, query.page);
  }
}