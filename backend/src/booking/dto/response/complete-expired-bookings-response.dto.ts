import { ApiProperty } from '@nestjs/swagger';

export class CompleteExpiredBookingsResponseDto {
    @ApiProperty({
        description: 'Number of ACTIVE bookings moved to COMPLETED.',
        example: 3,
    })
    completedCount: number;
}
