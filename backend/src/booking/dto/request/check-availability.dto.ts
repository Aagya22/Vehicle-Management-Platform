import { IsDateString, IsUUID } from 'class-validator';

export class CheckAvailabilityDto {
    @IsUUID()
    vehicleId: string;

    @IsDateString()
    pickupDateTime: string;

    @IsDateString()
    returnDateTime: string;
}
