import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    InternalServerErrorException,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, IsNull, QueryFailedError, Repository } from 'typeorm';

import { Document } from './entities/document.entity.js';
import { DocumentStatus } from './enums/document-status.enum.js';
import { DocumentType } from './enums/document-type.enum.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { Vehicle } from '../vehicles/entities/vehicle.entity.js';
import { DocumentStorageService } from './storage/document-storage.service.js';

import type { UploadDocumentDto } from './dto/request/upload-document.dto.js';
import type { RejectDocumentDto } from './dto/request/reject-document.dto.js';
import type { DocumentQueryDto } from './dto/request/document-query.dto.js';
import type {
    AdminDocumentResponseDto,
    DocumentListResponseDto,
    UserDocumentResponseDto,
} from './dto/response/document-response.dto.js';

const ROLE_ALLOWED_DOCUMENT_TYPES: Record<UserRole, DocumentType[]> = {
    [UserRole.CUSTOMER]: [
        DocumentType.CITIZENSHIP,
        DocumentType.DRIVING_LICENSE,
    ],
    [UserRole.OWNER]: [
        DocumentType.CITIZENSHIP,
        DocumentType.VEHICLE_REGISTRATION,
        DocumentType.VEHICLE_OWNERSHIP_PROOF,
    ],
    [UserRole.ADMIN]: [],
};

const VEHICLE_DOCUMENT_TYPES: DocumentType[] = [
    DocumentType.VEHICLE_REGISTRATION,
    DocumentType.VEHICLE_OWNERSHIP_PROOF,
];

const ACTIVE_DOCUMENT_STATUSES: DocumentStatus[] = [
    DocumentStatus.PENDING,
    DocumentStatus.APPROVED,
];

@Injectable()
export class DocumentsService {
    constructor(
        @InjectRepository(Document)
        private readonly documentRepository: Repository<Document>,

        @InjectRepository(Vehicle)
        private readonly vehicleRepository: Repository<Vehicle>,

        private readonly documentStorageService: DocumentStorageService,

        private readonly dataSource: DataSource,
    ) { }

    async uploadDocument(
        dto: UploadDocumentDto,
        file: Express.Multer.File,
        userId: string,
        userRole: UserRole,
    ): Promise<UserDocumentResponseDto> {
        if (!file) {
            throw new BadRequestException('Document file is required');
        }

        const allowedTypes = ROLE_ALLOWED_DOCUMENT_TYPES[userRole] ?? [];
        if (!allowedTypes.includes(dto.documentType)) {
            throw new ForbiddenException(
                'You are not allowed to upload this document type for your role',
            );
        }

        let resolvedVehicleId: string | null = null;

        if (VEHICLE_DOCUMENT_TYPES.includes(dto.documentType)) {
            if (!dto.vehicleId) {
                throw new BadRequestException(
                    'vehicleId is required for vehicle documents',
                );
            }

            const vehicle = await this.vehicleRepository.findOne({
                where: { id: dto.vehicleId },
            });

            if (!vehicle) {
                throw new NotFoundException('Vehicle not found');
            }

            if (!vehicle.ownerId || vehicle.ownerId !== userId) {
                throw new ForbiddenException(
                    'You can only upload documents for your own vehicles',
                );
            }

            resolvedVehicleId = vehicle.id;
        } else if (dto.vehicleId !== undefined) {
            throw new BadRequestException(
                'vehicleId is only allowed for vehicle documents',
            );
        }

        const existingActive = await this.documentRepository.findOne({
            where: {
                userId,
                vehicleId:
                    resolvedVehicleId === null ? IsNull() : resolvedVehicleId,
                documentType: dto.documentType,
                status: In(ACTIVE_DOCUMENT_STATUSES),
            },
        });

        if (existingActive) {
            throw new ConflictException(
                'An active submission already exists for this document type',
            );
        }

        const storedFile =
            await this.documentStorageService.savePrivateDocument(file);

        try {
            const document = this.documentRepository.create({
                userId,
                vehicleId: resolvedVehicleId,
                documentType: dto.documentType,
                storageProvider: storedFile.storageProvider,
                storageKey: storedFile.storageKey,
                mimeType: storedFile.mimeType,
                fileSize: storedFile.fileSize,
                status: DocumentStatus.PENDING,
                rejectionReason: null,
                reviewedById: null,
                reviewedAt: null,
                isDeleted: false,
                deletedAt: null,
            });

            const savedDocument = await this.documentRepository.save(document);

            return this.toUserDocumentResponse(savedDocument);
        } catch (error) {
            await this.documentStorageService.deletePrivateDocument(
                storedFile.storageProvider,
                storedFile.storageKey,
            );

            if (this.isUniqueConstraintError(error)) {
                throw new ConflictException(
                    'An active submission already exists for this document type',
                );
            }

            throw error;
        }
    }

    async findMyDocuments(
        userId: string,
        query: DocumentQueryDto,
    ): Promise<DocumentListResponseDto<UserDocumentResponseDto>> {
        const [documents, total] = await this.documentRepository.findAndCount({
            where: {
                userId,
                isDeleted: false,
                ...(query.documentType !== undefined
                    ? { documentType: query.documentType }
                    : {}),
                ...(query.status !== undefined ? { status: query.status } : {}),
            },
            skip: (query.page - 1) * query.limit,
            take: query.limit,
            order: {
                createdAt: 'DESC',
            },
        });

        return {
            data: documents.map((document) =>
                this.toUserDocumentResponse(document),
            ),
            meta: {
                total,
                page: query.page,
                limit: query.limit,
                totalPages: Math.ceil(total / query.limit),
            },
        };
    }

    async findMyDocumentById(
        id: string,
        userId: string,
    ): Promise<UserDocumentResponseDto> {
        const document = await this.documentRepository.findOne({
            where: {
                id,
                isDeleted: false,
            },
        });

        if (!document) {
            throw new NotFoundException('Document not found');
        }

        if (document.userId !== userId) {
            throw new ForbiddenException(
                'You do not have permission to access this document',
            );
        }

        return this.toUserDocumentResponse(document);
    }

    async deleteMyDocument(
        id: string,
        userId: string,
    ): Promise<{ message: string }> {
        const document = await this.documentRepository.findOne({
            where: {
                id,
                isDeleted: false,
            },
        });

        if (!document) {
            throw new NotFoundException('Document not found');
        }

        if (document.userId !== userId) {
            throw new ForbiddenException(
                'You do not have permission to delete this document',
            );
        }

        if (
            document.status === DocumentStatus.PENDING ||
            document.status === DocumentStatus.APPROVED
        ) {
            throw new BadRequestException(
                'Pending or approved documents cannot be deleted',
            );
        }

        document.isDeleted = true;
        document.deletedAt = new Date();
        await this.documentRepository.save(document);

        return {
            message: 'Document removed from your active list',
        };
    }

    async findPendingForAdmin(
        query: DocumentQueryDto,
    ): Promise<DocumentListResponseDto<AdminDocumentResponseDto>> {
        const [documents, total] = await this.documentRepository.findAndCount({
            where: {
                status: DocumentStatus.PENDING,
                isDeleted: false,
                ...(query.documentType !== undefined
                    ? { documentType: query.documentType }
                    : {}),
            },
            relations: {
                user: true,
                vehicle: true,
                reviewedBy: true,
            },
            skip: (query.page - 1) * query.limit,
            take: query.limit,
            order: {
                createdAt: 'ASC',
            },
        });

        return {
            data: documents.map((document) =>
                this.toAdminDocumentResponse(document),
            ),
            meta: {
                total,
                page: query.page,
                limit: query.limit,
                totalPages: Math.ceil(total / query.limit),
            },
        };
    }

    async findOneForAdmin(id: string): Promise<AdminDocumentResponseDto> {
        const document = await this.documentRepository.findOne({
            where: { id },
            relations: {
                user: true,
                vehicle: true,
                reviewedBy: true,
            },
        });

        if (!document) {
            throw new NotFoundException('Document not found');
        }

        return this.toAdminDocumentResponse(document);
    }

    async getDocumentFileForAdmin(
        id: string,
    ): Promise<{ buffer: Buffer; mimeType: string }> {
        const document = await this.documentRepository.findOne({
            where: { id },
        });

        if (!document) {
            throw new NotFoundException('Document not found');
        }

        const buffer = await this.documentStorageService.readPrivateDocument(
            document.storageProvider,
            document.storageKey,
        );

        return {
            buffer,
            mimeType: document.mimeType,
        };
    }

    async approveDocument(
        id: string,
        adminId: string,
    ): Promise<AdminDocumentResponseDto> {
        await this.dataSource.transaction(async (manager) => {
            const document = await manager
                .createQueryBuilder(Document, 'document')
                .setLock('pessimistic_write')
                .where('document.id = :id', { id })
                .getOne();

            if (!document) {
                throw new NotFoundException('Document not found');
            }

            if (document.status !== DocumentStatus.PENDING) {
                throw new BadRequestException(
                    'Only pending documents can be approved',
                );
            }

            document.status = DocumentStatus.APPROVED;
            document.reviewedById = adminId;
            document.reviewedAt = new Date();
            document.rejectionReason = null;

            await manager.save(Document, document);
        });

        return this.loadAdminDocumentResponseOrThrow(id);
    }

    async rejectDocument(
        id: string,
        adminId: string,
        dto: RejectDocumentDto,
    ): Promise<AdminDocumentResponseDto> {
        await this.dataSource.transaction(async (manager) => {
            const document = await manager
                .createQueryBuilder(Document, 'document')
                .setLock('pessimistic_write')
                .where('document.id = :id', { id })
                .getOne();

            if (!document) {
                throw new NotFoundException('Document not found');
            }

            if (document.status !== DocumentStatus.PENDING) {
                throw new BadRequestException(
                    'Only pending documents can be rejected',
                );
            }

            document.status = DocumentStatus.REJECTED;
            document.rejectionReason = dto.rejectionReason.trim();
            document.reviewedById = adminId;
            document.reviewedAt = new Date();

            await manager.save(Document, document);
        });

        return this.loadAdminDocumentResponseOrThrow(id);
    }

    private async loadAdminDocumentResponseOrThrow(
        id: string,
    ): Promise<AdminDocumentResponseDto> {
        const document = await this.documentRepository.findOne({
            where: { id },
            relations: {
                user: true,
                vehicle: true,
                reviewedBy: true,
            },
        });

        if (!document) {
            throw new InternalServerErrorException(
                'Document could not be retrieved',
            );
        }

        return this.toAdminDocumentResponse(document);
    }

    private isUniqueConstraintError(error: unknown): boolean {
        if (!(error instanceof QueryFailedError)) {
            return false;
        }

        const driverError = error.driverError as { code?: string } | undefined;
        return driverError?.code === '23505';
    }

    private toUserDocumentResponse(
        document: Document,
    ): UserDocumentResponseDto {
        return {
            id: document.id,
            documentType: document.documentType,
            vehicleId: document.vehicleId,
            status: document.status,
            rejectionReason: document.rejectionReason,
            mimeType: document.mimeType,
            fileSize: document.fileSize,
            reviewedAt: document.reviewedAt,
            createdAt: document.createdAt,
            updatedAt: document.updatedAt,
        };
    }

    private toAdminDocumentResponse(
        document: Document,
    ): AdminDocumentResponseDto {
        return {
            id: document.id,
            userId: document.userId,
            vehicleId: document.vehicleId,
            documentType: document.documentType,
            status: document.status,
            rejectionReason: document.rejectionReason,
            mimeType: document.mimeType,
            fileSize: document.fileSize,
            fileAccessPath: `/api/documents/admin/${document.id}/file`,
            signedAccessUrl: this.documentStorageService.getSignedAccessUrl(
                document.storageProvider,
                document.storageKey,
            ),
            reviewedById: document.reviewedById,
            reviewedAt: document.reviewedAt,
            isDeleted: document.isDeleted,
            deletedAt: document.deletedAt,
            ...(document.user
                ? {
                      user: {
                          id: document.user.id,
                          fullName: document.user.fullName,
                          email: document.user.email,
                          role: document.user.role,
                      },
                  }
                : {}),
            ...(document.vehicle !== undefined
                ? {
                      vehicle: document.vehicle
                          ? {
                                id: document.vehicle.id,
                                vehicleCode: document.vehicle.vehicleCode,
                                name: document.vehicle.name,
                                brand: document.vehicle.brand,
                                model: document.vehicle.model,
                            }
                          : null,
                  }
                : {}),
            ...(document.reviewedBy !== undefined
                ? {
                      reviewedBy: document.reviewedBy
                          ? {
                                id: document.reviewedBy.id,
                                fullName: document.reviewedBy.fullName,
                                email: document.reviewedBy.email,
                            }
                          : null,
                  }
                : {}),
            createdAt: document.createdAt,
            updatedAt: document.updatedAt,
        };
    }
}
