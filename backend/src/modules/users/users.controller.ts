import { Body, Controller, Delete, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../common/types/jwt-payload.type';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth('access-token')
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile (ACC-11)' })
  async getMe(@CurrentUser() user: JwtPayload) {
    return this.usersService.toSafe(await this.usersService.findById(user.sub));
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update current user profile (ACC-09)' })
  async updateMe(@CurrentUser() user: JwtPayload, @Body() body: any) {
    return this.usersService.update(user.sub, body);
  }

  @Delete('me')
  @ApiOperation({ summary: 'Deactivate account (ACC-12)' })
  async deactivateMe(@CurrentUser() user: JwtPayload) {
    return this.usersService.update(user.sub, { status: 'deactivated' } as any);
  }
}