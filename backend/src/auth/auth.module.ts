import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';

import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { UsersController } from '../users/users.controller.js';

import { RefreshToken } from './entities/refresh-token.entity.js';
import { UsersModule } from '../users/users.module.js';

import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';
import { RefreshTokensRepository } from './repositories/refresh-token.repository.js';

@Module({
    imports: [
        UsersModule,
        TypeOrmModule.forFeature([RefreshToken]),
        JwtModule.register({}),
    ],
    controllers: [
        AuthController,
        UsersController,
    ],
    providers: [
        AuthService,
        RefreshTokensRepository,
        JwtAuthGuard,
        RolesGuard,
    ],
    exports: [
        AuthService,
        JwtAuthGuard,
        RolesGuard,
        JwtModule,
    ],
})
export class AuthModule {}