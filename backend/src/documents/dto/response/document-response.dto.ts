import type { UserRole } from '../../../users/enums/user-role.enum.js';
import type { DocumentStatus } from '../../enums/document-status.enum.js';
import type { DocumentType } from '../../enums/document-type.enum.js';

export class DocumentPaginationMetaDto {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export class UserDocumentResponseDto {
    id: string;
    documentType: DocumentType;
    vehicleId: string | null;
    status: DocumentStatus;
    rejectionReason: string | null;
    mimeType: string;
    fileSize: number;
    reviewedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export class DocumentUserSummaryDto {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
}

export class DocumentReviewerSummaryDto {
    id: string;
    fullName: string;
    email: string;
}

export class DocumentVehicleSummaryDto {
    id: string;
    vehicleCode: string;
    name: string;
    brand: string;
    model: string;
}

export class AdminDocumentResponseDto {
    id: string;
    userId: string;
    vehicleId: string | null;
    documentType: DocumentType;
    status: DocumentStatus;
    rejectionReason: string | null;
    mimeType: string;
    fileSize: number;
    fileAccessPath: string;
    signedAccessUrl: string | null;
    reviewedById: string | null;
    reviewedAt: Date | null;
    isDeleted: boolean;
    deletedAt: Date | null;
    user?: DocumentUserSummaryDto;
    vehicle?: DocumentVehicleSummaryDto | null;
    reviewedBy?: DocumentReviewerSummaryDto | null;
    createdAt: Date;
    updatedAt: Date;
}

export class DocumentListResponseDto<T> {
    data: T[];
    meta: DocumentPaginationMetaDto;
}

export class VerificationStatusResponseDto {
    verified: boolean;
    requiredDocuments: DocumentType[];
    approvedDocuments: DocumentType[];
    pendingDocuments: DocumentType[];
    rejectedDocuments: DocumentType[];
    missingDocuments: DocumentType[];
}
