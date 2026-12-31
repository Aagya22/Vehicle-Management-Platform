import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    InternalServerErrorException,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';

import { Booking } from './entities/booking.entity.js';
import { BookingStatus } from './enums/booking-status.enum.js';
import { Vehicle, VehicleStatus } from '../vehicles/entities/vehicle.entity.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { VerificationService } from '../documents/verification.service.js';
import { ReviewsService } from '../reviews/reviews.service.js';
import type { VehicleRatingSummary } from '../reviews/reviews.service.js';

import type { CreateBookingDto } from './dto/request/create-booking.dto.js';
import type { CheckAvailabilityDto } from './dto/request/check-availability.dto.js';
import type { SearchAvailableVehiclesDto } from './dto/request/search-available-vehicles.dto.js';
import type { BookingQueryDto } from './dto/request/booking-query.dto.js';

import type { BookingResponseDto } from './dto/response/booking-response.dto.js';
import type { BookingListResponseDto } from './dto/response/booking-list-response.dto.js';
import type {
    AvailabilityResponseDto,
    AvailableVehiclesResponseDto,
} from './dto/response/availability-response.dto.js';
import type { VehicleResponseDto } from '../vehicles/dto/response/vehicle-response.dto.js';

const BLOCKING_BOOKING_STATUSES: BookingStatus[] = [
    BookingStatus.PENDING,
    BookingStatus.CONFIRMED,
    BookingStatus.ACTIVE,
];

const MS_PER_DAY = 86_400_000;

@Injectable()
export class BookingService {
    constructor(
        @InjectRepository(Booking)
        private readonly bookingRepository: Repository<Booking>,

        @InjectRepository(Vehicle)
        private readonly vehicleRepository: Repository<Vehicle>,

        private readonly dataSource: DataSource,

        private readonly verificationService: VerificationService,

        private readonly reviewsService: ReviewsService,
    ) { }

    async searchAvailableVehicles(
        query: SearchAvailableVehiclesDto,
        userId: string,
    ): Promise<AvailableVehiclesResponseDto> {
        const { pickupDate, returnDate } = this.parseAndValidateDateRange(
            query.pickupDateTime,
            query.returnDateTime,
            true,
        );

        const qb = this.vehicleRepository
            .createQueryBuilder('vehicle')
            .leftJoinAndSelect('vehicle.images', 'images')
            .where('vehicle.isActive = :isActive', { isActive: true })
            .andWhere('vehicle.status = :approvedStatus', {
                approvedStatus: VehicleStatus.APPROVED,
            })
            .andWhere('vehicle.pickupAddress IS NOT NULL')
            .andWhere("TRIM(vehicle.pickupAddress) != ''")
            .andWhere('(vehicle.ownerId IS NULL OR vehicle.ownerId != :userId)', {
                userId,
            });

        if (query.vehicleType !== undefined) {
            qb.andWhere('vehicle.vehicleType = :vehicleType', {
                vehicleType: query.vehicleType,
            });
        }

        qb.andWhere(
            `NOT EXISTS (
                SELECT 1 FROM bookings booking
                WHERE booking."vehicleId" = vehicle.id
                  AND booking.status IN (:...blockingStatuses)
                  AND booking."pickupDateTime" < :returnDate
                  AND booking."returnDateTime" > :pickupDate
            )`,
            {
                blockingStatuses: BLOCKING_BOOKING_STATUSES,
                pickupDate,
                returnDate,
            },
        );

        qb.orderBy('vehicle.createdAt', 'DESC')
            .addOrderBy('vehicle.vehicleCode', 'ASC')
            .skip((query.page - 1) * query.limit)
            .take(query.limit);

        const [vehicles, total] = await qb.getManyAndCount();
        const ratingSummaries =
            await this.reviewsService.getVehicleRatingSummaries(
                vehicles.map((vehicle) => vehicle.id),
            );

        return {
            data: vehicles.map((vehicle) => {
                const { totalDays, totalPrice } = this.calculatePricing(
                    vehicle.price,
                    pickupDate,
                    returnDate,
                );

                return {
                    vehicle: this.toVehicleResponse(
                        vehicle,
                        ratingSummaries.get(vehicle.id),
                    ),
                    dailyPrice: vehicle.price,
                    totalDays,
                    estimatedTotalPrice: totalPrice,
                };
            }),
            meta: {
                total,
                page: query.page,
                limit: query.limit,
                totalPages: Math.ceil(total / query.limit),
            },
        };
    }

    async checkAvailability(
        query: CheckAvailabilityDto,
        userId: string,
    ): Promise<AvailabilityResponseDto> {
        const { pickupDate, returnDate } = this.parseAndValidateDateRange(
            query.pickupDateTime,
            query.returnDateTime,
            true,
        );

        const vehicle = await this.vehicleRepository.findOne({
            where: {
                id: query.vehicleId,
            },
        });

        if (!vehicle) {
            throw new NotFoundException('Vehicle not found');
        }

        const { totalDays, totalPrice } = this.calculatePricing(
            vehicle.price,
            pickupDate,
            returnDate,
        );

        if (!vehicle.isActive || vehicle.status !== VehicleStatus.APPROVED) {
            return {
                vehicleId: vehicle.id,
                available: false,
                reason: 'Vehicle is not available for booking',
                dailyPrice: vehicle.price,
                totalDays,
                estimatedTotalPrice: totalPrice,
                pickupDateTime: pickupDate,
                returnDateTime: returnDate,
            };
        }

        if (!vehicle.pickupAddress || !vehicle.pickupAddress.trim()) {
            return {
                vehicleId: vehicle.id,
                available: false,
                reason: 'Vehicle pickup location is not configured',
                dailyPrice: vehicle.price,
                totalDays,
                estimatedTotalPrice: totalPrice,
                pickupDateTime: pickupDate,
                returnDateTime: returnDate,
            };
        }

        if (vehicle.ownerId && vehicle.ownerId === userId) {
            return {
                vehicleId: vehicle.id,
                available: false,
                reason: 'You cannot book your own vehicle',
                dailyPrice: vehicle.price,
                totalDays,
                estimatedTotalPrice: totalPrice,
                pickupDateTime: pickupDate,
                returnDateTime: returnDate,
            };
        }

        const hasOverlap = await this.hasOverlappingBooking(
            this.bookingRepository.manager,
            vehicle.id,
            pickupDate,
            returnDate,
        );

        return {
            vehicleId: vehicle.id,
            available: !hasOverlap,
            reason: hasOverlap
                ? 'Vehicle is already booked for the selected period'
                : null,
            dailyPrice: vehicle.price,
            totalDays,
            estimatedTotalPrice: totalPrice,
            pickupDateTime: pickupDate,
            returnDateTime: returnDate,
        };
    }

    async create(
        createBookingDto: CreateBookingDto,
        customerId: string,
    ): Promise<BookingResponseDto> {
        await this.verificationService.assertCustomerVerified(customerId);

        const { pickupDate, returnDate } = this.parseAndValidateDateRange(
            createBookingDto.pickupDateTime,
            createBookingDto.returnDateTime,
            true,
        );

        const savedBookingId = await this.dataSource.transaction(
            async (manager) => {
                const vehicle = await manager
                    .createQueryBuilder(Vehicle, 'vehicle')
                    .setLock('pessimistic_write')
                    .where('vehicle.id = :vehicleId', {
                        vehicleId: createBookingDto.vehicleId,
                    })
                    .getOne();

                if (!vehicle) {
                    throw new NotFoundException('Vehicle not found');
                }

                if (
                    !vehicle.isActive ||
                    vehicle.status !== VehicleStatus.APPROVED
                ) {
                    throw new BadRequestException(
                        'Vehicle is not available for booking',
                    );
                }

                if (vehicle.ownerId && vehicle.ownerId === customerId) {
                    throw new BadRequestException(
                        'You cannot book your own vehicle',
                    );
                }

                if (!vehicle.pickupAddress || !vehicle.pickupAddress.trim()) {
                    throw new BadRequestException(
                        'Vehicle pickup location is not configured',
                    );
                }

                const hasOverlap = await this.hasOverlappingBooking(
                    manager,
                    vehicle.id,
                    pickupDate,
                    returnDate,
                );

                if (hasOverlap) {
                    throw new ConflictException(
                        'Vehicle is already booked for the selected period',
                    );
                }

                const { totalDays, totalPrice } = this.calculatePricing(
                    vehicle.price,
                    pickupDate,
                    returnDate,
                );

                const pickupAddress = vehicle.pickupAddress.trim();
                const pickupLatitude = vehicle.pickupLatitude ?? null;
                const pickupLongitude = vehicle.pickupLongitude ?? null;

                const booking = manager.create(Booking, {
                    customerId,
                    vehicleId: vehicle.id,
                    pickupLocation: pickupAddress,
                    dropOffLocation: pickupAddress,
                    pickupAddress,
                    pickupLatitude,
                    pickupLongitude,
                    dropoffAddress: pickupAddress,
                    dropoffLatitude: pickupLatitude,
                    dropoffLongitude: pickupLongitude,
                    pickupDateTime: pickupDate,
                    returnDateTime: returnDate,
                    status: BookingStatus.PENDING,
                    dailyPriceSnapshot: vehicle.price,
                    totalDays,
                    totalPrice,
                });

                const savedBooking = await manager.save(Booking, booking);

                return savedBooking.id;
            },
        );

        return this.loadBookingResponseOrThrow(savedBookingId);
    }

    async findAllBookings(
        query: BookingQueryDto,
    ): Promise<BookingListResponseDto> {
        const [bookings, total] = await this.bookingRepository.findAndCount({
            where: {
                ...(query.status !== undefined ? { status: query.status } : {}),
            },
            relations: {
                vehicle: {
                    images: true,
                },
                customer: true,
            },
            skip: (query.page - 1) * query.limit,
            take: query.limit,
            order: {
                createdAt: 'DESC',
            },
        });

        return {
            data: await this.toBookingResponses(bookings),
            meta: {
                total,
                page: query.page,
                limit: query.limit,
                totalPages: Math.ceil(total / query.limit),
            },
        };
    }

    async findCustomerBookings(
        customerId: string,
        query: BookingQueryDto,
    ): Promise<BookingListResponseDto> {
        const [bookings, total] = await this.bookingRepository.findAndCount({
            where: {
                customerId,
                ...(query.status !== undefined ? { status: query.status } : {}),
            },
            relations: {
                vehicle: {
                    images: true,
                },
                customer: true,
            },
            skip: (query.page - 1) * query.limit,
            take: query.limit,
            order: {
                createdAt: 'DESC',
            },
        });

        return {
            data: await this.toBookingResponses(bookings),
            meta: {
                total,
                page: query.page,
                limit: query.limit,
                totalPages: Math.ceil(total / query.limit),
            },
        };
    }

    async findCustomerBookingById(
        id: string,
        actorId: string,
        actorRole?: UserRole,
    ): Promise<BookingResponseDto> {
        const booking = await this.bookingRepository.findOne({
            where: { id },
            relations: {
                vehicle: {
                    images: true,
                },
                customer: true,
            },
        });

        if (!booking) {
            throw new NotFoundException('Booking not found');
        }

        if (actorRole !== UserRole.ADMIN && booking.customerId !== actorId) {
            throw new ForbiddenException(
                'You do not have permission to view this booking',
            );
        }

        return (await this.toBookingResponses([booking]))[0];
    }

    async findOwnerBookings(
        ownerId: string,
        query: BookingQueryDto,
    ): Promise<BookingListResponseDto> {
        const [bookings, total] = await this.bookingRepository.findAndCount({
            where: {
                vehicle: {
                    ownerId,
                },
                ...(query.status !== undefined ? { status: query.status } : {}),
            },
            relations: {
                vehicle: {
                    images: true,
                },
                customer: true,
            },
            skip: (query.page - 1) * query.limit,
            take: query.limit,
            order: {
                createdAt: 'DESC',
            },
        });

        return {
            data: await this.toBookingResponses(bookings),
            meta: {
                total,
                page: query.page,
                limit: query.limit,
                totalPages: Math.ceil(total / query.limit),
            },
        };
    }

    async findOwnerBookingById(
        id: string,
        actorId: string,
        actorRole?: UserRole,
    ): Promise<BookingResponseDto> {
        const booking = await this.bookingRepository.findOne({
            where: { id },
            relations: {
                vehicle: {
                    images: true,
                },
                customer: true,
            },
        });

        if (!booking) {
            throw new NotFoundException('Booking not found');
        }

        if (
            actorRole !== UserRole.ADMIN &&
            (!booking.vehicle.ownerId || booking.vehicle.ownerId !== actorId)
        ) {
            throw new ForbiddenException(
                'You do not have permission to view this booking',
            );
        }

        return (await this.toBookingResponses([booking]))[0];
    }

    async cancelBooking(
        id: string,
        actorId: string,
        actorRole?: UserRole,
    ): Promise<BookingResponseDto> {
        await this.dataSource.transaction(async (manager) => {
            const booking = await manager
                .createQueryBuilder(Booking, 'booking')
                .setLock('pessimistic_write')
                .where('booking.id = :id', { id })
                .getOne();

            if (!booking) {
                throw new NotFoundException('Booking not found');
            }

            if (actorRole !== UserRole.ADMIN && booking.customerId !== actorId) {
                throw new ForbiddenException(
                    'You do not have permission to cancel this booking',
                );
            }

            if (
                booking.status !== BookingStatus.PENDING &&
                booking.status !== BookingStatus.CONFIRMED
            ) {
                throw new BadRequestException(
                    'Only pending or confirmed bookings can be cancelled',
                );
            }

            if (new Date() >= booking.pickupDateTime) {
                throw new BadRequestException(
                    'Cannot cancel a booking at or after pickup date/time',
                );
            }

            booking.status = BookingStatus.CANCELLED;
            await manager.save(Booking, booking);
        });

        return this.loadBookingResponseOrThrow(id);
    }

    async approveBooking(
        id: string,
        actorId: string,
        actorRole?: UserRole,
    ): Promise<BookingResponseDto> {
        await this.dataSource.transaction(async (manager) => {
            const booking = await manager
                .createQueryBuilder(Booking, 'booking')
                .setLock('pessimistic_write')
                .where('booking.id = :id', { id })
                .getOne();

            if (!booking) {
                throw new NotFoundException('Booking not found');
            }

            const vehicle = await manager
                .createQueryBuilder(Vehicle, 'vehicle')
                .setLock('pessimistic_write')
                .where('vehicle.id = :vehicleId', {
                    vehicleId: booking.vehicleId,
                })
                .getOne();

            if (!vehicle) {
                throw new NotFoundException('Vehicle not found');
            }

            if (
                actorRole !== UserRole.ADMIN &&
                (!vehicle.ownerId || vehicle.ownerId !== actorId)
            ) {
                throw new ForbiddenException(
                    'You do not have permission to manage this booking',
                );
            }

            if (booking.status !== BookingStatus.PENDING) {
                throw new BadRequestException(
                    'Only pending bookings can be approved',
                );
            }

            if (
                !vehicle.isActive ||
                vehicle.status !== VehicleStatus.APPROVED
            ) {
                throw new BadRequestException(
                    'Vehicle is not available for approval',
                );
            }

            const hasOverlap = await this.hasOverlappingBooking(
                manager,
                vehicle.id,
                booking.pickupDateTime,
                booking.returnDateTime,
                booking.id,
            );

            if (hasOverlap) {
                throw new ConflictException(
                    'Vehicle has an overlapping booking for the selected period',
                );
            }

            booking.status = BookingStatus.CONFIRMED;
            await manager.save(Booking, booking);
        });

        return this.loadBookingResponseOrThrow(id);
    }

    async rejectBooking(
        id: string,
        actorId: string,
        actorRole?: UserRole,
    ): Promise<BookingResponseDto> {
        await this.dataSource.transaction(async (manager) => {
            const booking = await manager
                .createQueryBuilder(Booking, 'booking')
                .setLock('pessimistic_write')
                .where('booking.id = :id', { id })
                .getOne();

            if (!booking) {
                throw new NotFoundException('Booking not found');
            }

            const vehicle = await manager.findOne(Vehicle, {
                where: {
                    id: booking.vehicleId,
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
                    'You do not have permission to manage this booking',
                );
            }

            if (booking.status !== BookingStatus.PENDING) {
                throw new BadRequestException(
                    'Only pending bookings can be rejected',
                );
            }

            booking.status = BookingStatus.REJECTED;
            await manager.save(Booking, booking);
        });

        return this.loadBookingResponseOrThrow(id);
    }

    async completeExpiredBookings(): Promise<{ completedCount: number }> {
        return this.dataSource.transaction(async (manager) => {
            const result = await manager
                .createQueryBuilder()
                .update(Booking)
                .set({ status: BookingStatus.COMPLETED })
                .where('"status" = :activeStatus', {
                    activeStatus: BookingStatus.ACTIVE,
                })
                .andWhere('"returnDateTime" <= :now', { now: new Date() })
                .execute();

            if (result.affected === undefined) {
                throw new InternalServerErrorException(
                    'Completed booking count could not be determined',
                );
            }

            return { completedCount: result.affected };
        });
    }

    private parseAndValidateDateRange(
        pickupIso: string,
        returnIso: string,
        requireFuturePickup: boolean,
    ): { pickupDate: Date; returnDate: Date } {
        const pickupDate = new Date(pickupIso);
        const returnDate = new Date(returnIso);

        if (
            Number.isNaN(pickupDate.getTime()) ||
            Number.isNaN(returnDate.getTime())
        ) {
            throw new BadRequestException(
                'Invalid pickup or return date/time',
            );
        }

        if (pickupDate >= returnDate) {
            throw new BadRequestException(
                'Pickup date/time must be before return date/time',
            );
        }

        if (requireFuturePickup && pickupDate <= new Date()) {
            throw new BadRequestException(
                'Pickup date/time must be in the future',
            );
        }

        return { pickupDate, returnDate };
    }

    private calculatePricing(
        dailyPrice: string,
        pickupDate: Date,
        returnDate: Date,
    ): { totalDays: number; totalPrice: string } {
        const durationMs = returnDate.getTime() - pickupDate.getTime();
        const totalDays = Math.max(1, Math.ceil(durationMs / MS_PER_DAY));

        const trimmed = dailyPrice.trim();
        const negative = trimmed.startsWith('-');
        const unsigned = negative ? trimmed.slice(1) : trimmed;
        const [wholePart, fractionalPart = ''] = unsigned.split('.');
        const normalizedFraction = fractionalPart.padEnd(2, '0').slice(0, 2);
        const centsPerDay =
            BigInt(wholePart || '0') * 100n + BigInt(normalizedFraction);
        const totalCents = centsPerDay * BigInt(totalDays);
        const wholeTotal = (totalCents / 100n).toString();
        const fracTotal = (totalCents % 100n).toString().padStart(2, '0');
        const totalPrice = `${negative ? '-' : ''}${wholeTotal}.${fracTotal}`;

        return { totalDays, totalPrice };
    }

    private async hasOverlappingBooking(
        manager: EntityManager,
        vehicleId: string,
        pickupDate: Date,
        returnDate: Date,
        excludeBookingId?: string,
    ): Promise<boolean> {
        const qb = manager
            .createQueryBuilder(Booking, 'booking')
            .where('booking.vehicleId = :vehicleId', { vehicleId })
            .andWhere('booking.status IN (:...blockingStatuses)', {
                blockingStatuses: BLOCKING_BOOKING_STATUSES,
            })
            .andWhere('booking.pickupDateTime < :returnDate', { returnDate })
            .andWhere('booking.returnDateTime > :pickupDate', { pickupDate });

        if (excludeBookingId !== undefined) {
            qb.andWhere('booking.id != :excludeBookingId', {
                excludeBookingId,
            });
        }

        const existingCount = await qb.getCount();

        return existingCount > 0;
    }

    private async loadBookingResponseOrThrow(
        id: string,
    ): Promise<BookingResponseDto> {
        const booking = await this.bookingRepository.findOne({
            where: { id },
            relations: {
                vehicle: {
                    images: true,
                },
                customer: true,
            },
        });

        if (!booking) {
            throw new InternalServerErrorException(
                'Booking could not be retrieved',
            );
        }

        return (await this.toBookingResponses([booking]))[0];
    }

    private async toBookingResponses(
        bookings: Booking[],
    ): Promise<BookingResponseDto[]> {
        const ratingSummaries =
            await this.reviewsService.getVehicleRatingSummaries(
                bookings.map((booking) => booking.vehicleId),
            );

        return bookings.map((booking) =>
            this.toBookingResponse(
                booking,
                ratingSummaries.get(booking.vehicleId),
            ),
        );
    }

    private toVehicleResponse(
        vehicle: Vehicle,
        ratingSummary?: VehicleRatingSummary,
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
            averageRating: ratingSummary?.averageRating ?? null,
            reviewCount: ratingSummary?.reviewCount ?? 0,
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

    private toBookingResponse(
        booking: Booking,
        ratingSummary?: VehicleRatingSummary,
    ): BookingResponseDto {
        return {
            id: booking.id,
            vehicleId: booking.vehicleId,
            customerId: booking.customerId,
            pickupLocation: booking.pickupLocation,
            dropOffLocation: booking.dropOffLocation,
            pickupAddress: booking.pickupAddress ?? booking.pickupLocation,
            pickupLatitude: booking.pickupLatitude ?? null,
            pickupLongitude: booking.pickupLongitude ?? null,
            dropoffAddress: booking.dropoffAddress ?? booking.dropOffLocation,
            dropoffLatitude: booking.dropoffLatitude ?? null,
            dropoffLongitude: booking.dropoffLongitude ?? null,
            pickupDateTime: booking.pickupDateTime,
            returnDateTime: booking.returnDateTime,
            status: booking.status,
            dailyPriceSnapshot: booking.dailyPriceSnapshot,
            totalDays: booking.totalDays,
            totalPrice: booking.totalPrice,
            vehicle: this.toVehicleResponse(booking.vehicle, ratingSummary),
            ...(booking.customer
                ? {
                      customer: {
                          id: booking.customer.id,
                          fullName: booking.customer.fullName,
                          email: booking.customer.email,
                      },
                  }
                : {}),
            createdAt: booking.createdAt,
            updatedAt: booking.updatedAt,
        };
    }
}
