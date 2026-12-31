import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
    IsInt,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
} from 'class-validator';

export class CreateReviewDto {
    @ApiProperty({ minimum: 1, maximum: 5, example: 5 })
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(5)
    rating: number;

    @ApiPropertyOptional({
        maxLength: 2000,
        example: 'Clean vehicle and a smooth rental experience.',
    })
    @IsOptional()
    @IsString()
    @MaxLength(2000)
    comment?: string | null;
}
