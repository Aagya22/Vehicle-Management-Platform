import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { Vehicle } from '../../vehicles/entities/vehicle.entity.js';
import { DocumentType } from '../enums/document-type.enum.js';
import { DocumentStatus } from '../enums/document-status.enum.js';

@Entity('documents')
@Index('IDX_documents_userId', ['userId'])
@Index('IDX_documents_vehicleId', ['vehicleId'])
@Index('IDX_documents_status', ['status'])
@Index('IDX_documents_user_type_status', ['userId', 'documentType', 'status'])
@Index('IDX_documents_vehicle_type_status', [
    'vehicleId',
    'documentType',
    'status',
])
export class Document {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ManyToOne(
        () => User,
        (user) => user.documents,
        { onDelete: 'RESTRICT' },
    )
    @JoinColumn({ name: 'userId' })
    user: Relation<User>;

    @Column({ type: 'uuid' })
    userId: string;

    @ManyToOne(
        () => Vehicle,
        (vehicle) => vehicle.documents,
        {
            nullable: true,
            onDelete: 'RESTRICT',
        },
    )
    @JoinColumn({ name: 'vehicleId' })
    vehicle: Relation<Vehicle> | null;

    @Column({ type: 'uuid', nullable: true })
    vehicleId: string | null;

    @Column({
        type: 'enum',
        enum: DocumentType,
    })
    documentType: DocumentType;

    @Column({ type: 'varchar', length: 32 })
    storageProvider: string;

    @Column({ type: 'varchar', length: 500, unique: true })
    storageKey: string;

    @Column({ type: 'varchar', length: 100 })
    mimeType: string;

    @Column({ type: 'int' })
    fileSize: number;

    @Column({
        type: 'enum',
        enum: DocumentStatus,
        default: DocumentStatus.PENDING,
    })
    status: DocumentStatus;

    @Column({ type: 'text', nullable: true })
    rejectionReason: string | null;

    @ManyToOne(
        () => User,
        (user) => user.reviewedDocuments,
        {
            nullable: true,
            onDelete: 'SET NULL',
        },
    )
    @JoinColumn({ name: 'reviewedById' })
    reviewedBy: Relation<User> | null;

    @Column({ type: 'uuid', nullable: true })
    reviewedById: string | null;

    @Column({ type: 'timestamptz', nullable: true })
    reviewedAt: Date | null;

    @Column({ type: 'boolean', default: false })
    isDeleted: boolean;

    @Column({ type: 'timestamptz', nullable: true })
    deletedAt: Date | null;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt: Date;
}
