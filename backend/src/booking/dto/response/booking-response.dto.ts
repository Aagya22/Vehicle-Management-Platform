import { BookingStatus } from '../../enums/booking-status.enum.js';
import type { VehicleResponseDto } from '../../../vehicles/dto/response/vehicle-response.dto.js';

export class BookingCustomerResponseDto {
    id: string;
    fullName: string;
    email: string;
}

export class BookingResponseDto {
    id: string;
    vehicleId: string;
    customerId: string;
    pickupLocation: string;
    dropOffLocation: string;
    pickupAddress: string | null;
    pickupLatitude: number | null;
    pickupLongitude: number | null;
    dropoffAddress: string | null;
    dropoffLatitude: number | null;
    dropoffLongitude: number | null;
    pickupDateTime: Date;
    returnDateTime: Date;
    status: BookingStatus;
    dailyPriceSnapshot: string;
    totalDays: number;
    totalPrice: string;
    vehicle: VehicleResponseDto;
    customer?: BookingCustomerResponseDto;
    createdAt: Date;
    updatedAt: Date;
}
