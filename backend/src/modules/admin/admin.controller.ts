import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  Delete,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../common/types/jwt-payload.type';
import { AdminService } from './admin.service';
import { CreateModeratorDto } from './dto/create-moderator.dto';
import { ListAccountsDto } from './dto/list-accounts.dto';

class ResetPasswordDto {
  @ApiProperty()
  @IsString()
  @MinLength(8)
  temporaryPassword: string;
}

@ApiTags('Admin')
@ApiBearerAuth('access-token')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Post('moderators')
  @ApiOperation({ summary: 'Create a moderator account (ACC-13)' })
  createModerator(
    @CurrentUser() adminUser: JwtPayload,
    @Body() dto: CreateModeratorDto,
  ) {
    return this.admin.createModerator(adminUser, dto);
  }

  @Get('accounts')
  @ApiOperation({ summary: 'List accounts with search + filter (ACC-14)' })
  listAccounts(@Query() query: ListAccountsDto) {
    return this.admin.listAccounts(query);
  }

  @Patch('accounts/:id/suspend')
  @ApiOperation({ summary: 'Suspend user/moderator (ACC-15, ACC-16)' })
  suspend(@CurrentUser() admin: JwtPayload, @Param('id') id: string) {
    return this.admin.suspendAccount(admin, id);
  }

  @Patch('accounts/:id/reactivate')
  @ApiOperation({ summary: 'Reactivate user/moderator (ACC-15, ACC-16)' })
  reactivate(@CurrentUser() admin: JwtPayload, @Param('id') id: string) {
    return this.admin.reactivateAccount(admin, id);
  }

  @Patch('providers/:type/:id/deactivate')
  @ApiOperation({ summary: 'Deactivate a hotel or airline (ACC-15)' })
  deactivateProvider(
    @CurrentUser() admin: JwtPayload,
    @Param('type') type: 'hotel' | 'airline',
    @Param('id') id: string,
  ) {
    return this.admin.deactivateProvider(admin, type, id);
  }

  @Patch('providers/:type/:id/reactivate')
  @ApiOperation({ summary: 'Reactivate a hotel or airline (ACC-15)' })
  reactivateProvider(
    @CurrentUser() admin: JwtPayload,
    @Param('type') type: 'hotel' | 'airline',
    @Param('id') id: string,
  ) {
    return this.admin.reactivateProvider(admin, type, id);
  }

  @Post('users/:id/reset-password')
  @ApiOperation({ summary: 'Reset a user password to a temp value (ACC-07a)' })
  resetPassword(
    @CurrentUser() admin: JwtPayload,
    @Param('id') id: string,
    @Body() dto: ResetPasswordDto,
  ) {
    return this.admin.resetPassword(admin, id, dto.temporaryPassword);
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'List admin audit logs (GEN-07)' })
  auditLogs(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.admin.getAuditLogs(page ? +page : 1, limit ? +limit : 10);
  }
    // ACC-17
  @Get('bookings')
  @ApiOperation({ summary: 'ACC-17: View all platform bookings' })
  async getAllBookings() {
    return this.admin.getAllBookings();
  }

  // GEN-09, GEN-10
  @Get('reports')
  @ApiOperation({ summary: 'GEN-09, GEN-10: View all content reports' })
  async getAllReports() {
    return this.admin.getAllReports();
  }

  // GEN-10
  @Patch('reports/:id')
  @ApiOperation({ summary: 'GEN-10: Resolve or dismiss a report' })
  async resolveReport(@Param('id') id: string, @Body('status') status: string) {
    return this.admin.resolveReport(id, status);
  }

  // GEN-10
  @Delete('content/:type/:id')
  @ApiOperation({ summary: 'GEN-10: Delete inappropriate content' })
  async deleteContent(@Param('type') type: string, @Param('id') id: string) {
    return this.admin.deleteContent(type, id);
  }
}