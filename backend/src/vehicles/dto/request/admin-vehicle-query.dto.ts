import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';

import { VehicleQueryDto } from './vehicle-query.dto.js';
import { VehicleStatus } from '../../entities/vehicle.entity.js';

export class AdminVehicleQueryDto extends VehicleQueryDto {
    @IsOptional()
    @IsEnum(VehicleStatus)
    status?: VehicleStatus;

    @IsOptional()
    @Transform(({ value }) => {
        if (value === 'true' || value === true) {
            return true;
        }
        if (value === 'false' || value === false) {
            return false;
        }
        return value;
    })
    @IsBoolean()
    isActive?: boolean;
}
