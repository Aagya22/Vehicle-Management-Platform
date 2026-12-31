
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
} from 'typeorm';

import type { Relation } from 'typeorm';

import { RefreshToken } from '../../auth/entities/refresh-token.entity.js';
import { UserRole } from '../enums/user-role.enum.js';
import { Vehicle } from '../../vehicles/entities/vehicle.entity.js';
import { Booking } from '../../booking/entities/booking.entity.js';
import { Document } from '../../documents/entities/document.entity.js';
import { Review } from '../../reviews/entities/review.entity.js';

@Entity('users')
export class User {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar' })
    fullName: string;

    @Column({ type: 'varchar', unique: true })
    email: string;

    @Column({ type: 'varchar' })
    passwordHash: string;

    @Column({
        type: 'enum',
        enum: UserRole,
        default: UserRole.CUSTOMER,
    })
    role: UserRole;

    @Column({ type: 'varchar', nullable: true })
    profilePictureUrl: string | null;

    @Column({ type: 'varchar', nullable: true })
    profilePicturePublicId: string | null;

    @Column({ type: 'varchar', nullable: true, select: false })
    resetPasswordToken: string | null;

    @Column({ type: 'timestamp', nullable: true, select: false })
    resetPasswordExpires: Date | null;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @OneToMany(
        () => RefreshToken,
        (refreshToken) => refreshToken.user,
    )
    refreshTokens: Relation<RefreshToken[]>;

    @OneToMany(
        () => Vehicle,
        (vehicle) => vehicle.owner,
    )
    vehicles: Relation<Vehicle[]>;

    @OneToMany(
        () => Booking,
        (booking) => booking.customer,
    )
    bookings: Relation<Booking[]>;

    @OneToMany(
        () => Document,
        (document) => document.user,
    )
    documents: Relation<Document[]>;

    @OneToMany(
        () => Document,
        (document) => document.reviewedBy,
    )
    reviewedDocuments: Relation<Document[]>;

    @OneToMany(
        () => Review,
        (review) => review.customer,
    )
    reviews: Relation<Review[]>;
}
