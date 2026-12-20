
import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiTags,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';

import type { Request } from 'express';

import { UsersService } from './users.services.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ProfilePictureInterceptor } from './interceptors/profile-picture.interceptor.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

type AuthenticatedRequest = Request & {
  user: {
    sub: string;
  };
};

@ApiTags('Users')
@ApiBearerAuth('access-token')
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
  ) {}

  // GET /api/users/me - View profile
  @Get('me')
  getProfile(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.getProfile(
      request.user.sub,
    );
  }

  // PATCH /api/users/me - Update profile
  @Patch('me')
  updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(
      request.user.sub,
      dto,
    );
  }

  // POST /api/users/me/profile-picture - Upload profile picture
  @Post('me/profile-picture')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        profilePicture: {
          type: 'string',
          format: 'binary',
        },
      },
      required: ['profilePicture'],
    },
  })
  @UseInterceptors(ProfilePictureInterceptor)
  uploadProfilePicture(
    @Req() request: AuthenticatedRequest,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.usersService.uploadProfilePicture(
      request.user.sub,
      file,
    );
  }

  // DELETE /api/users/me/profile-picture - Remove profile picture
  @Delete('me/profile-picture')
  removeProfilePicture(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.removeProfilePicture(
      request.user.sub,
    );
  }
}
