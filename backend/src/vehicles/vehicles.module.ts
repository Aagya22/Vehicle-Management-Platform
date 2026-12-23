import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { VehiclesController } from './vehicles.controller.js';
import { VehiclesService } from './vehicles.service.js';
import { Vehicle } from './entities/vehicle.entity.js';
import { CloudinaryModule } from '../cloudinary/cloudinary.module.js';
import { VehicleImage } from './entities/vehicle-image.entity.js';
import { AuthModule } from '../auth/auth.module.js';
import { DocumentsModule } from '../documents/documents.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Vehicle, VehicleImage]),
    CloudinaryModule,
    AuthModule,
    DocumentsModule,
  ],
  controllers: [VehiclesController],
  providers: [VehiclesService],
})
export class VehiclesModule { }
