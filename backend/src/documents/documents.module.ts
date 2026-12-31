import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';

import { AuthModule } from '../auth/auth.module.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';

import { Vehicle } from '../vehicles/entities/vehicle.entity.js';
import { Document } from './entities/document.entity.js';
import { DocumentsController } from './documents.controller.js';
import { DocumentsService } from './documents.service.js';
import { VerificationService } from './verification.service.js';
import { DocumentStorageService } from './storage/document-storage.service.js';

@Module({
    imports: [
        ConfigModule,
        JwtModule.register({}),
        TypeOrmModule.forFeature([Document, Vehicle]),
        AuthModule,
    ],
    controllers: [DocumentsController],
    providers: [
        DocumentsService,
        VerificationService,
        DocumentStorageService,
        JwtAuthGuard,
        RolesGuard,
    ],
    exports: [VerificationService],
})
export class DocumentsModule {}