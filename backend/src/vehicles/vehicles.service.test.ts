import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Repository } from 'typeorm';

import type { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import type { ReviewsService } from '../reviews/reviews.service.js';
import { CreateVehicleDto } from './dto/request/create-vehicle.dto.js';
import { Vehicle, VehicleStatus, VehicleType } from './entities/vehicle.entity.js';
import { VehicleImage } from './entities/vehicle-image.entity.js';
import { VehiclesService } from './vehicles.service.js';

test('vehicle creation returns an empty rating without querying reviews', async () => {
    const now = new Date('2026-01-01T00:00:00.000Z');
    const vehicle = {
        id: 'vehicle-id',
        vehicleCode: 'VEH-001',
        name: 'Test vehicle',
        brand: 'Test',
        model: 'Model',
        vehicleType: VehicleType.CAR,
        year: 2026,
        description: null,
        price: '25.00',
        status: VehicleStatus.PENDING,
        isActive: true,
        pickupAddress: null,
        pickupLatitude: null,
        pickupLongitude: null,
        ownerId: null,
        images: [],
        createdAt: now,
        updatedAt: now,
    } as unknown as Vehicle;
    const vehicleRepository = {
        create: (values: Partial<Vehicle>) => values,
        save: async (values: Partial<Vehicle>) => ({
            ...values,
            id: vehicle.id,
        }),
        findOne: async () => vehicle,
    } as unknown as Repository<Vehicle>;
    const vehicleImageRepository = {
        create: (values: Partial<VehicleImage>) => values,
        save: async (values: Partial<VehicleImage>[]) => values,
    } as unknown as Repository<VehicleImage>;
    const cloudinaryService = {
        uploadImage: async () => ({
            secure_url: 'https://example.test/vehicle.jpg',
            public_id: 'vehicle-image',
        }),
    } as unknown as CloudinaryService;
    const reviewsService = {
        getVehicleRatingSummaries: async () => {
            throw new Error('New vehicle should not query review summaries');
        },
    } as unknown as ReviewsService;

    const service = new VehiclesService(
        vehicleRepository,
        vehicleImageRepository,
        cloudinaryService,
        reviewsService,
    );
    const dto = Object.assign(new CreateVehicleDto(), {
        vehicleCode: 'VEH-001',
        name: 'Test vehicle',
        brand: 'Test',
        model: 'Model',
        vehicleType: VehicleType.CAR,
        year: 2026,
        price: 25,
    });
    const file = { buffer: Buffer.from('test') } as Express.Multer.File;

    const response = await service.create(dto, [file]);

    assert.equal(response.id, 'vehicle-id');
    assert.equal(response.averageRating, null);
    assert.equal(response.reviewCount, 0);
});
