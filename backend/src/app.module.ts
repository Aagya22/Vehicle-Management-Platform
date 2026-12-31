
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { getDatabaseConfig } from './config/database.config.js';

import { AuthModule } from './auth/auth.module.js';
import { VehiclesModule } from './vehicles/vehicles.module.js';
import { BookingModule } from './booking/booking.module.js';
import { DocumentsModule } from './documents/documents.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
        }),

        TypeOrmModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: getDatabaseConfig,
        }),

        AuthModule,
        VehiclesModule,
        BookingModule,
        DocumentsModule,
        ReviewsModule,
    ],
    controllers: [AppController],
    providers: [AppService],
})
export class AppModule {}
