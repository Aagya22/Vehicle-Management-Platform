import { Type } from 'class-transformer';
import {
    IsDateString,
    IsEnum,
    IsInt,
    IsOptional,
    Max,
    Min,
} from 'class-validator';

import { VehicleType } from '../../../vehicles/entities/vehicle.entity.js';

export class SearchAvailableVehiclesDto {
    @IsOptional()
    @IsEnum(VehicleType)
    vehicleType?: VehicleType;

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
