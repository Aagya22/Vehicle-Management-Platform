import { IsEnum, IsOptional, IsUUID } from 'class-validator';

import { DocumentType } from '../../enums/document-type.enum.js';

export class UploadDocumentDto {
    @IsEnum(DocumentType)
    documentType: DocumentType;

    @IsOptional()
    @IsUUID()
    vehicleId?: string;
}
