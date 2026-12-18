import {
    IsDateString,
    IsNotEmpty,
    IsString,
    IsUUID,
    MaxLength,
} from 'class-validator';

export class CreateBookingDto {
    @IsUUID()
    vehicleId: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    pickupLocation: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    dropOffLocation: string;

    @IsDateString()
    pickupDateTime: string;

    @IsDateString()
    returnDateTime: string;
}
