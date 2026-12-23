import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';

import { DocumentType } from '../../enums/document-type.enum.js';
import { DocumentStatus } from '../../enums/document-status.enum.js';

export class DocumentQueryDto {
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page: number = 1;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    limit: number = 10;

    @IsOptional()
    @IsEnum(DocumentType)
    documentType?: DocumentType;

    @IsOptional()
    @IsEnum(DocumentStatus)
    status?: DocumentStatus;
}
