import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
    DataSource,
    EntityManager,
    QueryFailedError,
    Repository,
} from 'typeorm';

import { Booking } from '../booking/entities/booking.entity.js';
import { BookingStatus } from '../booking/enums/booking-status.enum.js';
import { Vehicle } from '../vehicles/entities/vehicle.entity.js';
import { Review } from './entities/review.entity.js';

import type { CreateReviewDto } from './dto/request/create-review.dto.js';
import type { UpdateReviewDto } from './dto/request/update-review.dto.js';
import type { ReviewQueryDto } from './dto/request/review-query.dto.js';
import type {
    ReviewListResponseDto,
    ReviewResponseDto,
    VehicleReviewListResponseDto,
} from './dto/response/review-response.dto.js';

export interface VehicleRatingSummary {
    averageRating: number | null;
    reviewCount: number;
}

interface VehicleReviewAggregate {
    vehicleId: string;
    averageRating: string;
    reviewCount: string;
}

@Injectable()
export class ReviewsService {
    constructor(
        @InjectRepository(Review)
        private readonly reviewRepository: Repository<Review>,

        @InjectRepository(Vehicle)
        private readonly vehicleRepository: Repository<Vehicle>,

        private readonly dataSource: DataSource,
    ) {}

    async createReview(
        bookingId: string,
        customerId: string,
        dto: CreateReviewDto,
    ): Promise<ReviewResponseDto> {
        try {
            return await this.dataSource.transaction(async (manager) => {
                const booking = await manager.findOne(Booking, {
                    where: { id: bookingId },
                    lock: { mode: 'pessimistic_write' },
                });

                if (!booking) {
                    throw new NotFoundException('Booking not found');
                }

                if (booking.customerId !== customerId) {
                    throw new ForbiddenException(
                        'You can only review your own completed bookings',
                    );
                }

                if (booking.status !== BookingStatus.COMPLETED) {
                    throw new BadRequestException(
                        'Only completed bookings can be reviewed',
                    );
                }

                const existingReview = await manager.findOne(Review, {
                    where: { bookingId: booking.id },
                });

                if (existingReview) {
                    throw new ConflictException(
                        'A review already exists for this booking',
                    );
                }

                const review = manager.create(Review, {
                    bookingId: booking.id,
                    vehicleId: booking.vehicleId,
                    customerId: booking.customerId,
                    rating: dto.rating,
                    comment: this.normalizeComment(dto.comment),
                    isHidden: false,
                });

                return this.toReviewResponse(
                    await manager.save(Review, review),
                );
            });
        } catch (error) {
            if (this.isUniqueConstraintError(error)) {
                throw new ConflictException(
                    'A review already exists for this booking',
                );
            }

            throw error;
        }
    }

    async findVehicleReviews(
        vehicleId: string,
        query: ReviewQueryDto,
    ): Promise<VehicleReviewListResponseDto> {
        const vehicleExists = await this.vehicleRepository.exist({
            where: { id: vehicleId },
        });

        if (!vehicleExists) {
            throw new NotFoundException('Vehicle not found');
        }

        const [reviews, total] = await this.reviewRepository.findAndCount({
            where: {
                vehicleId,
                isHidden: false,
            },
            skip: (query.page - 1) * query.limit,
            take: query.limit,
            order: {
                createdAt: 'DESC',
            },
        });

        return {
            data: reviews.map((review) => ({
                id: review.id,
                rating: review.rating,
                comment: review.comment,
                createdAt: review.createdAt,
            })),
            meta: this.toPaginationMeta(total, query),
        };
    }

    async findMyReviews(
        customerId: string,
        query: ReviewQueryDto,
    ): Promise<ReviewListResponseDto> {
        const [reviews, total] = await this.reviewRepository.findAndCount({
            where: { customerId },
            skip: (query.page - 1) * query.limit,
            take: query.limit,
            order: {
                createdAt: 'DESC',
            },
        });

        return {
            data: reviews.map((review) => this.toReviewResponse(review)),
            meta: this.toPaginationMeta(total, query),
        };
    }

    async findAllForAdmin(
        query: ReviewQueryDto,
    ): Promise<ReviewListResponseDto> {
        const [reviews, total] = await this.reviewRepository.findAndCount({
            skip: (query.page - 1) * query.limit,
            take: query.limit,
            order: {
                createdAt: 'DESC',
            },
        });

        return {
            data: reviews.map((review) => this.toReviewResponse(review)),
            meta: this.toPaginationMeta(total, query),
        };
    }

    async updateMyReview(
        id: string,
        customerId: string,
        dto: UpdateReviewDto,
    ): Promise<ReviewResponseDto> {
        if (dto.rating === undefined && dto.comment === undefined) {
            throw new BadRequestException(
                'At least one of rating or comment must be provided',
            );
        }

        return this.dataSource.transaction(async (manager) => {
            const review = await this.findReviewForUpdate(manager, id);

            this.assertReviewOwner(review, customerId);

            if (dto.rating !== undefined) {
                review.rating = dto.rating;
            }

            if (dto.comment !== undefined) {
                review.comment = this.normalizeComment(dto.comment);
            }

            return this.toReviewResponse(
                await manager.save(Review, review),
            );
        });
    }

    async deleteMyReview(id: string, customerId: string): Promise<void> {
        await this.dataSource.transaction(async (manager) => {
            const review = await this.findReviewForUpdate(manager, id);

            this.assertReviewOwner(review, customerId);

            await manager.remove(Review, review);
        });
    }

    async setReviewHidden(
        id: string,
        isHidden: boolean,
    ): Promise<ReviewResponseDto> {
        return this.dataSource.transaction(async (manager) => {
            const review = await this.findReviewForUpdate(manager, id);
            review.isHidden = isHidden;

            return this.toReviewResponse(
                await manager.save(Review, review),
            );
        });
    }

    async getVehicleRatingSummaries(
        vehicleIds: string[],
    ): Promise<Map<string, VehicleRatingSummary>> {
        const summaries = new Map<string, VehicleRatingSummary>();

        for (const vehicleId of vehicleIds) {
            summaries.set(vehicleId, {
                averageRating: null,
                reviewCount: 0,
            });
        }

        if (vehicleIds.length === 0) {
            return summaries;
        }

        const aggregates = await this.reviewRepository
            .createQueryBuilder('review')
            .select('review.vehicleId', 'vehicleId')
            .addSelect('AVG(review.rating)', 'averageRating')
            .addSelect('COUNT(review.id)', 'reviewCount')
            .where('review.vehicleId IN (:...vehicleIds)', { vehicleIds })
            .andWhere('review.isHidden = :isHidden', { isHidden: false })
            .groupBy('review.vehicleId')
            .getRawMany<VehicleReviewAggregate>();

        for (const aggregate of aggregates) {
            summaries.set(aggregate.vehicleId, {
                averageRating: Number(
                    Number(aggregate.averageRating).toFixed(2),
                ),
                reviewCount: Number(aggregate.reviewCount),
            });
        }

        return summaries;
    }

    private async findReviewForUpdate(
        manager: EntityManager,
        id: string,
    ): Promise<Review> {
        const review = await manager.findOne(Review, {
            where: { id },
            lock: { mode: 'pessimistic_write' },
        });

        if (!review) {
            throw new NotFoundException('Review not found');
        }

        return review;
    }

    private assertReviewOwner(review: Review, customerId: string): void {
        if (review.customerId !== customerId) {
            throw new ForbiddenException(
                'You do not have permission to manage this review',
            );
        }
    }

    private normalizeComment(comment: string | null | undefined): string | null {
        const normalized = comment?.trim();
        return normalized || null;
    }

    private toReviewResponse(review: Review): ReviewResponseDto {
        return {
            id: review.id,
            bookingId: review.bookingId,
            vehicleId: review.vehicleId,
            customerId: review.customerId,
            rating: review.rating,
            comment: review.comment,
            isHidden: review.isHidden,
            createdAt: review.createdAt,
            updatedAt: review.updatedAt,
        };
    }

    private toPaginationMeta(
        total: number,
        query: ReviewQueryDto,
    ): ReviewListResponseDto['meta'] {
        return {
            total,
            page: query.page,
            limit: query.limit,
            totalPages: Math.ceil(total / query.limit),
        };
    }

    private isUniqueConstraintError(error: unknown): boolean {
        if (!(error instanceof QueryFailedError)) {
            return false;
        }

        const driverError = error.driverError as
            | { code?: string }
            | undefined;
        return driverError?.code === '23505';
    }
}
