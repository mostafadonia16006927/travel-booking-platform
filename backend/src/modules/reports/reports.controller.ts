
import {
  Body,
  Controller,
  Post,
  UseGuards,
  Get,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { JwtPayload } from '../../common/types/jwt-payload.type';

import { Patch, Param } from '@nestjs/common';
import { ReportStatus } from './schemas/report.schema';

import { CreateReportDto } from './dto/create-report.dto';
import { ReportsService } from './reports.service';

@ApiTags('Reports')
@Controller('reports')
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('traveler')
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'Submit a report about content (GEN-09)',
  })
  @ApiCreatedResponse({
    description: 'The report was submitted successfully.',
  })
  @ApiBadRequestResponse()
  @ApiConflictResponse({
    description: 'The user has already reported this content.',
  })
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  createReport(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateReportDto,
  ) {
    return this.reportsService.createReport(
      user.sub,
      dto,
    );
  }
    @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiCookieAuth()
  @ApiOperation({
    summary: 'GEN-10: Resolve a report (dismiss, hide, or delete)',
  })
  resolveReport(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body('status') status: ReportStatus,
  ) {
    return this.reportsService.resolveReport(id, status, user.sub);
  }
  @Get()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@ApiCookieAuth()
@ApiOperation({ summary: 'GEN-09: List all open reports' })
findAll() {
  return this.reportsService.findOpenReports();
}
}
