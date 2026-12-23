import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module.js';
import { Vehicle } from '../vehicles/entities/vehicle.entity.js';
import { Document } from './entities/document.entity.js';
import { DocumentsController } from './documents.controller.js';
import { DocumentsService } from './documents.service.js';
import { VerificationService } from './verification.service.js';
import { DocumentStorageService } from './storage/document-storage.service.js';

@Module({
    imports: [
        ConfigModule,
        TypeOrmModule.forFeature([Document, Vehicle]),
        AuthModule,
    ],
    controllers: [DocumentsController],
    providers: [DocumentsService, VerificationService, DocumentStorageService],
    exports: [VerificationService],
})
export class DocumentsModule { }
