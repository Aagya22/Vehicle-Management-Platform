import { IsEnum } from 'class-validator';

import { VehicleStatus } from '../../entities/vehicle.entity.js';

export class UpdateVehicleStatusDto {
    @IsEnum(VehicleStatus)
    status: VehicleStatus;
}
