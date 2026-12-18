import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from './enums/user-role.enum.js';
import { UsersService } from './users.services.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import { UserQueryDto } from './dto/user-query.dto.js';

interface AuthenticatedRequest extends Request {
  user?: {
    id?: string;
    sub?: string;
    role?: UserRole;
  };
}

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll(@Query() query: UserQueryDto) {
    return this.usersService.findAllUsers(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findUserByIdOrThrow(id);
  }

  @Patch(':id/role')
  updateRole(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserRoleDto,
  ) {
    const actingAdminId = this.getAuthenticatedUserId(req);
    return this.usersService.updateUserRole(id, dto.role, actingAdminId);
  }

  @Delete(':id')
  remove(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const actingAdminId = this.getAuthenticatedUserId(req);
    return this.usersService.deleteUserByAdmin(id, actingAdminId);
  }

  private getAuthenticatedUserId(req: AuthenticatedRequest): string {
    const userId = req.user?.id ?? req.user?.sub;

    if (!userId) {
      throw new UnauthorizedException('Authenticated user ID is missing');
    }

    return userId;
  }
}
