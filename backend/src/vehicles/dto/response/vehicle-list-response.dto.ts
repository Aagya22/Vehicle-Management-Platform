import { VehicleResponseDto } from './vehicle-response.dto.js';

export class VehiclePaginationMetaDto {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export class VehicleListResponseDto {
    data: VehicleResponseDto[];
    meta: VehiclePaginationMetaDto;
}
