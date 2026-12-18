import { Type } from 'class-transformer';
import {
    IsDateString,
    IsEnum,
    IsInt,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
} from 'class-validator';

import { VehicleType } from '../../../vehicles/entities/vehicle.entity.js';

export class SearchAvailableVehiclesDto {
    @IsOptional()
    @IsEnum(VehicleType)
    vehicleType?: VehicleType;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    pickupLocation?: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    dropOffLocation?: string;

    @IsDateString()
    pickupDateTime: string;

    @IsDateString()
    returnDateTime: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page: number = 1;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    limit: number = 10;
}
