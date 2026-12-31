import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BookingController } from './booking.controller.js';
import { BookingService } from './booking.service.js';
import { Booking } from './entities/booking.entity.js';
import { Vehicle } from '../vehicles/entities/vehicle.entity.js';
import { AuthModule } from '../auth/auth.module.js';
import { DocumentsModule } from '../documents/documents.module.js';
import { ReviewsModule } from '../reviews/reviews.module.js';

@Module({
    imports: [
        TypeOrmModule.forFeature([Booking, Vehicle]),
        AuthModule,
        DocumentsModule,
        ReviewsModule,
    ],
    controllers: [BookingController],
    providers: [BookingService],
})
export class BookingModule {}