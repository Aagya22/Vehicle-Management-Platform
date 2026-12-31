import { Transform, Type } from 'class-transformer';
import {
    IsBoolean,
    IsEnum,
    IsInt,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
} from 'class-validator';

import { VehicleType } from '../../entities/vehicle.entity.js';

function parseOptionalCoordinate(value: unknown): number | undefined {
    if (value === '' || value === null || value === undefined) {
        return undefined;
    }

    return typeof value === 'number' ? value : Number(value);
}

export class UpdateVehicleDto {
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    vehicleCode?: string;

    @IsOptional()
    @IsString()
    @IsNotEmpty()
    name?: string;

    @IsOptional()
    @IsString()
    @IsNotEmpty()
    brand?: string;

    @IsOptional()
    @IsString()
    @IsNotEmpty()
    model?: string;

    @IsOptional()
    @IsEnum(VehicleType)
    vehicleType?: VehicleType;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1900)
    @Max(2100)
    year?: number;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @Type(() => Number)
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0)
    price?: number;

    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    pickupAddress?: string;

    @IsOptional()
    @Transform(({ value }) => parseOptionalCoordinate(value))
    @IsNumber()
    @Min(-90)
    @Max(90)
    pickupLatitude?: number;

    @IsOptional()
    @Transform(({ value }) => parseOptionalCoordinate(value))
    @IsNumber()
    @Min(-180)
    @Max(180)
    pickupLongitude?: number;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
