import {
    Injectable,
    InternalServerErrorException,
    BadRequestException,
    NotFoundException,
    ForbiddenException,
    ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Vehicle, VehicleStatus } from './entities/vehicle.entity.js';
import { VehicleImage } from './entities/vehicle-image.entity.js';
import { UserRole } from '../users/enums/user-role.enum.js';

import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { VerificationService } from '../documents/verification.service.js';
import { CreateVehicleDto } from './dto/request/create-vehicle.dto.js';
import { UpdateVehicleDto } from './dto/request/update-vehicle.dto.js';
import type { AdminVehicleQueryDto } from './dto/request/admin-vehicle-query.dto.js';

import type { VehicleResponseDto } from './dto/response/vehicle-response.dto.js';
import type { VehicleListResponseDto } from './dto/response/vehicle-list-response.dto.js';

@Injectable()
export class VehiclesService {
    constructor(
        @InjectRepository(Vehicle)
        private readonly vehicleRepository: Repository<Vehicle>,

        @InjectRepository(VehicleImage)
        private readonly vehicleImageRepository: Repository<VehicleImage>,

        private readonly cloudinaryService: CloudinaryService,

        private readonly verificationService: VerificationService,
    ) { }

    async findAll(
        page: number,
        limit: number,
    ): Promise<VehicleListResponseDto> {
        const [vehicles, total] = await this.vehicleRepository.findAndCount({
            where: {
                isActive: true,
                status: VehicleStatus.APPROVED,
            },
            relations: {
                images: true,
            },
            skip: (page - 1) * limit,
            take: limit,
            order: {
                createdAt: 'DESC',
                vehicleCode: 'ASC',
            },
        });

        return {
            data: vehicles.map((vehicle) =>
                this.toVehicleResponse(vehicle),
            ),
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    async findAllForAdmin(
        query: AdminVehicleQueryDto,
    ): Promise<VehicleListResponseDto> {
        const [vehicles, total] = await this.vehicleRepository.findAndCount({
            where: {
                ...(query.status !== undefined ? { status: query.status } : {}),
                ...(query.isActive !== undefined
                    ? { isActive: query.isActive }
                    : {}),
            },
            relations: {
                images: true,
            },
            skip: (query.page - 1) * query.limit,
            take: query.limit,
            order: {
                createdAt: 'DESC',
                vehicleCode: 'ASC',
            },
        });

        return {
            data: vehicles.map((vehicle) =>
                this.toVehicleResponse(vehicle),
            ),
            meta: {
                total,
                page: query.page,
                limit: query.limit,
                totalPages: Math.ceil(total / query.limit),
            },
        };
    }

    async findOne(id: string): Promise<VehicleResponseDto> {
        const vehicle = await this.vehicleRepository.findOne({
            where: {
                id,
                isActive: true,
            },
            relations: {
                images: true,
            },
        });

        if (!vehicle) {
            throw new NotFoundException('Vehicle not found');
        }

        return this.toVehicleResponse(vehicle);
    }

    async findMyVehicles(
        ownerId: string,
        page: number,
        limit: number,
    ): Promise<VehicleListResponseDto> {
        const [vehicles, total] = await this.vehicleRepository.findAndCount({
            where: {
                ownerId,
            },
            relations: {
                images: true,
            },
            skip: (page - 1) * limit,
            take: limit,
            order: {
                createdAt: 'DESC',
                vehicleCode: 'ASC',
            },
        });

        return {
            data: vehicles.map((vehicle) =>
                this.toVehicleResponse(vehicle),
            ),
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    async create(
        createVehicleDto: CreateVehicleDto,
        files: Express.Multer.File[],
        ownerId: string,
    ): Promise<VehicleResponseDto> {
        if (!files || files.length === 0) {
            throw new BadRequestException(
                'At least one vehicle image is required',
            );
        }

        const pickupLatitude = createVehicleDto.pickupLatitude ?? null;
        const pickupLongitude = createVehicleDto.pickupLongitude ?? null;
        this.validateCoordinates(pickupLatitude, pickupLongitude);

        const existingVehicle = await this.vehicleRepository.findOne({
            where: {
                vehicleCode: createVehicleDto.vehicleCode,
            },
        });

        if (existingVehicle) {
            throw new ConflictException('Vehicle code already exists');
        }

        const uploadResults = await Promise.all(
            files.map((file) =>
                this.cloudinaryService.uploadImage(file),
            ),
        );

        const vehicle = this.vehicleRepository.create({
            vehicleCode: createVehicleDto.vehicleCode,
            name: createVehicleDto.name,
            brand: createVehicleDto.brand,
            model: createVehicleDto.model,
            vehicleType: createVehicleDto.vehicleType,
            year: createVehicleDto.year,
            description: createVehicleDto.description ?? null,
            price: createVehicleDto.price.toString(),
            status: VehicleStatus.PENDING,
            isActive: true,
            pickupAddress: createVehicleDto.pickupAddress.trim(),
            pickupLatitude,
            pickupLongitude,
            ownerId,
        });

        const savedVehicle = await this.vehicleRepository.save(vehicle);

        const vehicleImages = uploadResults.map((result, index) =>
            this.vehicleImageRepository.create({
                imageUrl: result.secure_url,
                publicId: result.public_id,
                isPrimary: index === 0,
                displayOrder: index,
                vehicleId: savedVehicle.id,
            }),
        );

        await this.vehicleImageRepository.save(vehicleImages);

        const createdVehicle = await this.vehicleRepository.findOne({
            where: {
                id: savedVehicle.id,
            },
            relations: {
                images: true,
            },
        });

        if (!createdVehicle) {
            throw new InternalServerErrorException(
                'Vehicle was created but could not be retrieved',
            );
        }

        return this.toVehicleResponse(createdVehicle);
    }

    async update(
        id: string,
        updateVehicleDto: UpdateVehicleDto,
        actorId: string,
        actorRole?: UserRole,
    ): Promise<VehicleResponseDto> {
        const vehicle = await this.vehicleRepository.findOne({
            where: {
                id,
            },
            relations: {
                images: true,
            },
        });

        if (!vehicle) {
            throw new NotFoundException('Vehicle not found');
        }

        if (
            actorRole !== UserRole.ADMIN &&
            (!vehicle.ownerId || vehicle.ownerId !== actorId)
        ) {
            throw new ForbiddenException(
                'You do not have permission to update this vehicle',
            );
        }

        if (
            updateVehicleDto.vehicleCode !== undefined &&
            updateVehicleDto.vehicleCode !== vehicle.vehicleCode
        ) {
            const existingVehicle = await this.vehicleRepository.findOne({
                where: {
                    vehicleCode: updateVehicleDto.vehicleCode,
                },
            });

            if (existingVehicle) {
                throw new ConflictException('Vehicle code already exists');
            }

            vehicle.vehicleCode = updateVehicleDto.vehicleCode;
        }

        if (updateVehicleDto.name !== undefined) {
            vehicle.name = updateVehicleDto.name;
        }

        if (updateVehicleDto.brand !== undefined) {
            vehicle.brand = updateVehicleDto.brand;
        }

        if (updateVehicleDto.model !== undefined) {
            vehicle.model = updateVehicleDto.model;
        }

        if (updateVehicleDto.vehicleType !== undefined) {
            vehicle.vehicleType = updateVehicleDto.vehicleType;
        }

        if (updateVehicleDto.year !== undefined) {
            vehicle.year = updateVehicleDto.year;
        }

        if (updateVehicleDto.description !== undefined) {
            vehicle.description = updateVehicleDto.description;
        }

        if (updateVehicleDto.price !== undefined) {
            vehicle.price = updateVehicleDto.price.toString();
        }

        if (updateVehicleDto.pickupAddress !== undefined) {
            vehicle.pickupAddress = updateVehicleDto.pickupAddress.trim();
        }

        if (updateVehicleDto.pickupLatitude !== undefined) {
            vehicle.pickupLatitude = updateVehicleDto.pickupLatitude;
        }

        if (updateVehicleDto.pickupLongitude !== undefined) {
            vehicle.pickupLongitude = updateVehicleDto.pickupLongitude;
        }

        this.validateCoordinates(
            vehicle.pickupLatitude ?? null,
            vehicle.pickupLongitude ?? null,
        );

        if (updateVehicleDto.isActive !== undefined) {
            vehicle.isActive = updateVehicleDto.isActive;
        }

        await this.vehicleRepository.save(vehicle);

        const updatedVehicle = await this.vehicleRepository.findOne({
            where: {
                id: vehicle.id,
            },
            relations: {
                images: true,
            },
        });

        if (!updatedVehicle) {
            throw new InternalServerErrorException(
                'Vehicle was updated but could not be retrieved',
            );
        }

        return this.toVehicleResponse(updatedVehicle);
    }

    async updateStatus(
        id: string,
        status: VehicleStatus,
    ): Promise<VehicleResponseDto> {
        const vehicle = await this.vehicleRepository.findOne({
            where: {
                id,
            },
            relations: {
                images: true,
            },
        });

        if (!vehicle) {
            throw new NotFoundException('Vehicle not found');
        }

        if (status === VehicleStatus.APPROVED) {
            await this.verificationService.assertVehicleReadyForPublicListing(
                vehicle,
            );
        }

        vehicle.status = status;
        await this.vehicleRepository.save(vehicle);

        const updatedVehicle = await this.vehicleRepository.findOne({
            where: {
                id: vehicle.id,
            },
            relations: {
                images: true,
            },
        });

        if (!updatedVehicle) {
            throw new InternalServerErrorException(
                'Vehicle status was updated but could not be retrieved',
            );
        }

        return this.toVehicleResponse(updatedVehicle);
    }

    async deactivate(
        id: string,
        actorId: string,
        actorRole?: UserRole,
    ): Promise<VehicleResponseDto> {
        const vehicle = await this.vehicleRepository.findOne({
            where: {
                id,
            },
            relations: {
                images: true,
            },
        });

        if (!vehicle) {
            throw new NotFoundException('Vehicle not found');
        }

        if (
            actorRole !== UserRole.ADMIN &&
            (!vehicle.ownerId || vehicle.ownerId !== actorId)
        ) {
            throw new ForbiddenException(
                'You do not have permission to deactivate this vehicle',
            );
        }

        vehicle.isActive = false;
        await this.vehicleRepository.save(vehicle);

        const deactivatedVehicle = await this.vehicleRepository.findOne({
            where: {
                id: vehicle.id,
            },
            relations: {
                images: true,
            },
        });

        if (!deactivatedVehicle) {
            throw new InternalServerErrorException(
                'Vehicle was deactivated but could not be retrieved',
            );
        }

        return this.toVehicleResponse(deactivatedVehicle);
    }

    private validateCoordinates(
        latitude: number | null,
        longitude: number | null,
    ): void {
        if ((latitude === null) !== (longitude === null)) {
            throw new BadRequestException(
                'Both pickupLatitude and pickupLongitude must be provided together',
            );
        }
    }

    private toVehicleResponse(
        vehicle: Vehicle,
    ): VehicleResponseDto {
        const sortedImages = [...(vehicle.images ?? [])].sort(
            (a, b) => a.displayOrder - b.displayOrder,
        );

        return {
            id: vehicle.id,
            vehicleCode: vehicle.vehicleCode,
            name: vehicle.name,
            brand: vehicle.brand,
            model: vehicle.model,
            vehicleType: vehicle.vehicleType,
            year: vehicle.year,
            description: vehicle.description,
            price: vehicle.price,
            status: vehicle.status,
            isActive: vehicle.isActive,
            pickupAddress: vehicle.pickupAddress ?? null,
            pickupLatitude: vehicle.pickupLatitude ?? null,
            pickupLongitude: vehicle.pickupLongitude ?? null,
            ownerId: vehicle.ownerId,
            images: sortedImages.map((image) => ({
                id: image.id,
                imageUrl: image.imageUrl,
                isPrimary: image.isPrimary,
                displayOrder: image.displayOrder,
                createdAt: image.createdAt,
            })),
            createdAt: vehicle.createdAt,
            updatedAt: vehicle.updatedAt,
        };
    }
}
