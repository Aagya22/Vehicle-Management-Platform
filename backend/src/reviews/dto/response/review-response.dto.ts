import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ReviewResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty()
    bookingId: string;

    @ApiProperty()
    vehicleId: string;

    @ApiProperty()
    customerId: string;

    @ApiProperty({ minimum: 1, maximum: 5 })
    rating: number;

    @ApiPropertyOptional({ nullable: true })
    comment: string | null;

    @ApiProperty()
    isHidden: boolean;

    @ApiProperty()
    createdAt: Date;

    @ApiProperty()
    updatedAt: Date;
}

export class VehicleReviewResponseDto {
    @ApiProperty()
    id: string;

    @ApiProperty({ minimum: 1, maximum: 5 })
    rating: number;

    @ApiPropertyOptional({ nullable: true })
    comment: string | null;

    @ApiProperty()
    createdAt: Date;
}

export class ReviewPaginationMetaDto {
    @ApiProperty()
    total: number;

    @ApiProperty()
    page: number;

    @ApiProperty()
    limit: number;

    @ApiProperty()
    totalPages: number;
}

export class ReviewListResponseDto {
    @ApiProperty({ type: () => [ReviewResponseDto] })
    data: ReviewResponseDto[];

    @ApiProperty({ type: () => ReviewPaginationMetaDto })
    meta: ReviewPaginationMetaDto;
}

export class VehicleReviewListResponseDto {
    @ApiProperty({ type: () => [VehicleReviewResponseDto] })
    data: VehicleReviewResponseDto[];

    @ApiProperty({ type: () => ReviewPaginationMetaDto })
    meta: ReviewPaginationMetaDto;
}
