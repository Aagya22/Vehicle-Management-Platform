import { CreateVehicleDto } from './create-vehicle.dto.js';

export class UploadVehicleDto extends CreateVehicleDto {
    images: string[];
}
