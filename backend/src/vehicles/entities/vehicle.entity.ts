
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';

import type { Relation } from 'typeorm';

import { VehicleImage } from './vehicle-image.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { Booking } from '../../booking/entities/booking.entity.js';
import { Document } from '../../documents/entities/document.entity.js';
import { Review } from '../../reviews/entities/review.entity.js';

export enum VehicleType {
    CAR = 'CAR',
    MOTORCYCLE = 'MOTORCYCLE',
    SCOOTER = 'SCOOTER',
    VAN = 'VAN',
    BUS = 'BUS',
    TRUCK = 'TRUCK',
    PICKUP = 'PICKUP',
}

export enum VehicleStatus {
    PENDING = 'PENDING',
    APPROVED = 'APPROVED',
    REJECTED = 'REJECTED',
}

@Entity('vehicles')
export class Vehicle {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 20, unique: true })
    vehicleCode: string;

    @Column({ type: 'varchar', length: 150 })
    name: string;

    @Column({ type: 'varchar', length: 100 })
    brand: string;

    @Column({ type: 'varchar', length: 100 })
    model: string;

    @Column({
        type: 'enum',
        enum: VehicleType,
    })
    vehicleType: VehicleType;

    @Column({ type: 'int' })
    year: number;

    @Column({ type: 'text', nullable: true })
    description: string | null;

    @Column({ type: 'decimal', precision: 12, scale: 2 })
    price: string;

    @Column({
        type: 'enum',
        enum: VehicleStatus,
        default: VehicleStatus.PENDING,
    })
    status: VehicleStatus;

    @Column({ type: 'boolean', default: true })
    isActive: boolean;

    @Column({ type: 'varchar', length: 255, nullable: true })
    pickupAddress: string | null;

    @Column({ type: 'double precision', nullable: true })
    pickupLatitude: number | null;

    @Column({ type: 'double precision', nullable: true })
    pickupLongitude: number | null;

    @ManyToOne(
        () => User,
        (user) => user.vehicles,
        {
            nullable: true,
            onDelete: 'CASCADE',
        },
    )
    @JoinColumn({ name: 'ownerId' })
    owner: Relation<User> | null;

    @Index('IDX_vehicles_ownerId')
    @Column({ type: 'uuid', nullable: true })
    ownerId: string | null;

    @OneToMany(
        () => VehicleImage,
        (vehicleImage) => vehicleImage.vehicle,
    )
    images: VehicleImage[];

    @OneToMany(
        () => Booking,
        (booking) => booking.vehicle,
    )
    bookings: Relation<Booking[]>;

    @OneToMany(
        () => Document,
        (document) => document.vehicle,
    )
    documents: Relation<Document[]>;

    @OneToMany(
        () => Review,
        (review) => review.vehicle,
    )
    reviews: Relation<Review[]>;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt: Date;
}
