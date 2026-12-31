import type { VehicleResponseDto } from '../../../vehicles/dto/response/vehicle-response.dto.js';
import type { BookingPaginationMetaDto } from './booking-list-response.dto.js';

export class AvailabilityResponseDto {
    vehicleId: string;
    available: boolean;
    reason: string | null;
    dailyPrice: string;
    totalDays: number;
    estimatedTotalPrice: string;
    pickupDateTime: Date;
    returnDateTime: Date;
}

export class AvailableVehicleItemDto {
    vehicle: VehicleResponseDto;
    dailyPrice: string;
    totalDays: number;
    estimatedTotalPrice: string;
}

export class AvailableVehiclesResponseDto {
    data: AvailableVehicleItemDto[];
    meta: BookingPaginationMetaDto;
}
