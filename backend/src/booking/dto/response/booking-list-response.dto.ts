import type { BookingResponseDto } from './booking-response.dto.js';

export class BookingPaginationMetaDto {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export class BookingListResponseDto {
    data: BookingResponseDto[];
    meta: BookingPaginationMetaDto;
}
