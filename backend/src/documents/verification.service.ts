import {
    BadRequestException,
    ForbiddenException,
    Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

import { Document } from './entities/document.entity.js';
import { DocumentStatus } from './enums/document-status.enum.js';
import { DocumentType } from './enums/document-type.enum.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import type { Vehicle } from '../vehicles/entities/vehicle.entity.js';
import type { VerificationStatusResponseDto } from './dto/response/document-response.dto.js';

const CUSTOMER_REQUIRED_DOCUMENTS: DocumentType[] = [
    DocumentType.CITIZENSHIP,
    DocumentType.DRIVING_LICENSE,
];

const OWNER_IDENTITY_REQUIRED_DOCUMENTS: DocumentType[] = [
    DocumentType.CITIZENSHIP,
];

const VEHICLE_REQUIRED_DOCUMENTS: DocumentType[] = [
    DocumentType.VEHICLE_REGISTRATION,
    DocumentType.VEHICLE_OWNERSHIP_PROOF,
];

@Injectable()
export class VerificationService {
    constructor(
        @InjectRepository(Document)
        private readonly documentRepository: Repository<Document>,
    ) { }

    async getCustomerVerificationStatus(
        customerId: string,
    ): Promise<VerificationStatusResponseDto> {
        const documents = await this.documentRepository.find({
            where: {
                userId: customerId,
                vehicleId: IsNull(),
                isDeleted: false,
            },
            order: {
                createdAt: 'DESC',
            },
        });

        return this.evaluateRequiredDocuments(
            CUSTOMER_REQUIRED_DOCUMENTS,
            documents,
        );
    }

    async assertCustomerVerified(customerId: string): Promise<void> {
        const status = await this.getCustomerVerificationStatus(customerId);

        if (!status.verified) {
            const unapproved = [
                ...status.missingDocuments,
                ...status.pendingDocuments,
                ...status.rejectedDocuments,
            ];

            throw new ForbiddenException(
                `Customer document verification incomplete. Approved documents required: ${unapproved.join(', ')}`,
            );
        }
    }

    async getOwnerIdentityStatus(
        ownerId: string,
    ): Promise<VerificationStatusResponseDto> {
        const documents = await this.documentRepository.find({
            where: {
                userId: ownerId,
                vehicleId: IsNull(),
                isDeleted: false,
            },
            order: {
                createdAt: 'DESC',
            },
        });

        return this.evaluateRequiredDocuments(
            OWNER_IDENTITY_REQUIRED_DOCUMENTS,
            documents,
        );
    }

    async getVehicleDocumentsStatus(
        ownerId: string,
        vehicleId: string,
    ): Promise<VerificationStatusResponseDto> {
        const documents = await this.documentRepository.find({
            where: {
                userId: ownerId,
                vehicleId,
                isDeleted: false,
            },
            order: {
                createdAt: 'DESC',
            },
        });

        return this.evaluateRequiredDocuments(
            VEHICLE_REQUIRED_DOCUMENTS,
            documents,
        );
    }

    async getUserVerificationSummary(
        userId: string,
        role: UserRole,
    ): Promise<VerificationStatusResponseDto> {
        if (role === UserRole.CUSTOMER) {
            return this.getCustomerVerificationStatus(userId);
        }

        if (role === UserRole.OWNER) {
            return this.getOwnerIdentityStatus(userId);
        }

        return {
            verified: true,
            requiredDocuments: [],
            approvedDocuments: [],
            pendingDocuments: [],
            rejectedDocuments: [],
            missingDocuments: [],
        };
    }

    async assertVehicleReadyForPublicListing(vehicle: Vehicle): Promise<void> {
        if (!vehicle.ownerId) {
            throw new BadRequestException(
                'Vehicle must belong to an owner before public approval',
            );
        }

        const ownerIdentity = await this.getOwnerIdentityStatus(
            vehicle.ownerId,
        );

        if (!ownerIdentity.verified) {
            throw new BadRequestException(
                'Vehicle owner must have approved CITIZENSHIP verification before listing vehicles publicly',
            );
        }

        const vehicleDocs = await this.getVehicleDocumentsStatus(
            vehicle.ownerId,
            vehicle.id,
        );

        if (!vehicleDocs.verified) {
            const unapproved = [
                ...vehicleDocs.missingDocuments,
                ...vehicleDocs.pendingDocuments,
                ...vehicleDocs.rejectedDocuments,
            ];

            throw new BadRequestException(
                `Vehicle verification incomplete. Approved documents required: ${unapproved.join(', ')}`,
            );
        }
    }

    private evaluateRequiredDocuments(
        requiredDocuments: DocumentType[],
        documents: Document[],
    ): VerificationStatusResponseDto {
        const approvedDocuments: DocumentType[] = [];
        const pendingDocuments: DocumentType[] = [];
        const rejectedDocuments: DocumentType[] = [];
        const missingDocuments: DocumentType[] = [];

        for (const docType of requiredDocuments) {
            const matchingDocs = documents.filter(
                (doc) => doc.documentType === docType,
            );

            if (
                matchingDocs.some(
                    (doc) => doc.status === DocumentStatus.APPROVED,
                )
            ) {
                approvedDocuments.push(docType);
            } else if (
                matchingDocs.some(
                    (doc) => doc.status === DocumentStatus.PENDING,
                )
            ) {
                pendingDocuments.push(docType);
            } else if (
                matchingDocs.some(
                    (doc) => doc.status === DocumentStatus.REJECTED,
                )
            ) {
                rejectedDocuments.push(docType);
            } else {
                missingDocuments.push(docType);
            }
        }

        return {
            verified: approvedDocuments.length === requiredDocuments.length,
            requiredDocuments: [...requiredDocuments],
            approvedDocuments,
            pendingDocuments,
            rejectedDocuments,
            missingDocuments,
        };
    }
}
