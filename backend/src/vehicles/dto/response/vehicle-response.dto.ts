import { VehicleStatus, VehicleType } from '../../entities/vehicle.entity.js';
import { VehicleImageResponseDto } from './vehicle-image-response.dto.js';

export class VehicleResponseDto {
    id: string;
    vehicleCode: string;
    name: string;
    brand: string;
    model: string;
    vehicleType: VehicleType;
    year: number;
    description: string | null;
    price: string;
    status: VehicleStatus;
    isActive: boolean;
    pickupAddress: string | null;
    pickupLatitude: number | null;
    pickupLongitude: number | null;
    ownerId: string | null;
    images: VehicleImageResponseDto[];
    createdAt: Date;
    updatedAt: Date;
}
