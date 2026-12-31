
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
    VehicleType,
    VehicleStatus,
} from '../../entities/vehicle.entity.js';

import { VehicleImageResponseDto } from './vehicle-image-response.dto.js';

export class VehicleResponseDto {
    @ApiProperty({
        example: '550e8400-e29b-41d4-a716-446655440000',
    })
    id: string;

    @ApiProperty({
        example: 'VEH-001',
    })
    vehicleCode: string;

    @ApiProperty({
        example: 'Toyota Corolla',
    })
    name: string;

    @ApiProperty({
        example: 'Toyota',
    })
    brand: string;

    @ApiProperty({
        example: 'Corolla',
    })
    model: string;

    @ApiProperty({
        enum: VehicleType,
        example: VehicleType.CAR,
    })
    vehicleType: VehicleType;

    @ApiProperty({
        example: 2023,
    })
    year: number;

    @ApiProperty({
        example: 'Well-maintained vehicle',
        nullable: true,
    })
    description: string | null;

    @ApiProperty({
        example: '3500000.00',
        description: 'Vehicle price represented as a decimal string',
    })
    price: string;

    @ApiProperty({
        example: 4.5,
        nullable: true,
        description: 'Average rating from visible reviews, rounded to two decimals',
    })
    averageRating: number | null;

    @ApiProperty({
        example: 12,
        description: 'Number of visible reviews',
    })
    reviewCount: number;

    @ApiProperty({
        enum: VehicleStatus,
        example: VehicleStatus.APPROVED,
    })
    status: VehicleStatus;

    @ApiProperty({
        example: true,
    })
    isActive: boolean;

    @ApiPropertyOptional({
        example: 'Kathmandu, Nepal',
        nullable: true,
    })
    pickupAddress: string | null;

    @ApiPropertyOptional({
        example: 27.7172,
        nullable: true,
    })
    pickupLatitude: number | null;

    @ApiPropertyOptional({
        example: 85.3240,
        nullable: true,
    })
    pickupLongitude: number | null;

    @ApiPropertyOptional({
        example: '550e8400-e29b-41d4-a716-446655440000',
        nullable: true,
    })
    ownerId: string | null;

    @ApiProperty({
        type: () => [VehicleImageResponseDto],
    })
    images: VehicleImageResponseDto[];

    @ApiProperty({
        example: '2026-11-20T08:00:00.000Z',
    })
    createdAt: Date;

    @ApiProperty({
        example: '2026-11-20T08:00:00.000Z',
    })
    updatedAt: Date;
}
