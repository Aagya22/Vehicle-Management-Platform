import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

import { UserRole } from '../../users/enums/user-role.enum.js';
import { UsersService } from '../../users/users.services.js';

export interface JwtPayload {
  sub: string;
  email?: string;
  role?: UserRole;
}

export interface AuthenticatedUserPayload {
  id: string;
  sub: string;
  email: string;
  role: UserRole;
}

type AuthenticatedRequest = Request & {
  user?: AuthenticatedUserPayload;
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Access token is required');
    }

    const token = authHeader.substring(7);

    let payload: JwtPayload;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(
        token,
        {
          secret: this.configService.getOrThrow<string>(
            'JWT_ACCESS_SECRET',
          ),
        },
      );
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired access token',
      );
    }

    if (!payload.sub) {
      throw new UnauthorizedException('Invalid access token');
    }

    const user = await this.usersService.findById(payload.sub);

    if (!user) {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    request.user = {
      id: user.id,
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return true;
  }
}
