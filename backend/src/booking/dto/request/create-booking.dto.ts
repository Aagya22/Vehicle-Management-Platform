import { IsDateString, IsUUID } from 'class-validator';

export class CreateBookingDto {
    @IsUUID()
    vehicleId: string;

    @IsDateString()
    pickupDateTime: string;

    @IsDateString()
    returnDateTime: string;
}
