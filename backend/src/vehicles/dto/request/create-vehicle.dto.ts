import {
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
import { Transform, Type } from 'class-transformer';

import { VehicleType } from '../../entities/vehicle.entity.js';

function parseOptionalCoordinate(value: unknown): number | undefined {
    if (value === '' || value === null || value === undefined) {
        return undefined;
    }

    return typeof value === 'number' ? value : Number(value);
}

export class CreateVehicleDto {
    @IsString()
    @IsNotEmpty()
    vehicleCode: string;

    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsNotEmpty()
    brand: string;

    @IsString()
    @IsNotEmpty()
    model: string;

    @IsEnum(VehicleType)
    vehicleType: VehicleType;

    @Type(() => Number)
    @IsInt()
    @Min(1900)
    @Max(2100)
    year: number;

    @IsOptional()
    @IsString()
    description?: string;

    @Type(() => Number)
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0)
    price: number;

    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    pickupAddress: string;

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
}
