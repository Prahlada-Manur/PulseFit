import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { JwtPayload } from '../common/jwt-payload.interface.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({
    summary: 'Get current user',
    description: 'Returns the profile of the authenticated user.',
  })
  getMe(@CurrentUser() user: JwtPayload) {
    return this.usersService.getMe(user.sub);
  }

  @Patch('me')
  @ApiOperation({
    summary: 'Update current user',
    description: 'Updates profile fields for the authenticated user.',
  })
  updateMe(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.updateMe(user.sub, dto);
  }

  @Delete('me')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Delete current user',
    description: 'Permanently deletes the authenticated user account.',
  })
  async deleteMe(@CurrentUser() user: JwtPayload): Promise<void> {
    await this.usersService.deleteMe(user.sub);
  }
}
