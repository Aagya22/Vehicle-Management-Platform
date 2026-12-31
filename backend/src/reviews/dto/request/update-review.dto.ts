import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
    IsInt,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
    ValidateIf,
} from 'class-validator';

export class UpdateReviewDto {
    @ApiPropertyOptional({ minimum: 1, maximum: 5, example: 4 })
    @ValidateIf((_object, value) => value !== undefined)
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(5)
    rating?: number;

    @ApiPropertyOptional({
        maxLength: 2000,
        nullable: true,
        example: 'Updated comment.',
    })
    @IsOptional()
    @IsString()
    @MaxLength(2000)
    comment?: string | null;
}
