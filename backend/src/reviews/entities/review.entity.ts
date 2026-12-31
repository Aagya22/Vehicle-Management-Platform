import {
    Check,
    Column,
    CreateDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    OneToOne,
    PrimaryGeneratedColumn,
    Unique,
    UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';

import { Booking } from '../../booking/entities/booking.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { Vehicle } from '../../vehicles/entities/vehicle.entity.js';

@Entity('reviews')
@Unique('UQ_reviews_bookingId', ['bookingId'])
@Check('CHK_reviews_rating', '"rating" BETWEEN 1 AND 5')
@Index('IDX_reviews_vehicle_visibility_createdAt', [
    'vehicleId',
    'isHidden',
    'createdAt',
])
@Index('IDX_reviews_customer_createdAt', ['customerId', 'createdAt'])
export class Review {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @OneToOne(
        () => Booking,
        (booking) => booking.review,
        { onDelete: 'RESTRICT' },
    )
    @JoinColumn({ name: 'bookingId' })
    booking: Relation<Booking>;

    @Column({ type: 'uuid' })
    bookingId: string;

    @ManyToOne(
        () => Vehicle,
        (vehicle) => vehicle.reviews,
        { onDelete: 'RESTRICT' },
    )
    @JoinColumn({ name: 'vehicleId' })
    vehicle: Relation<Vehicle>;

    @Column({ type: 'uuid' })
    vehicleId: string;

    @ManyToOne(
        () => User,
        (user) => user.reviews,
        { onDelete: 'RESTRICT' },
    )
    @JoinColumn({ name: 'customerId' })
    customer: Relation<User>;

    @Column({ type: 'uuid' })
    customerId: string;

    @Column({ type: 'smallint' })
    rating: number;

    @Column({ type: 'text', nullable: true })
    comment: string | null;

    @Column({ type: 'boolean', default: false })
    isHidden: boolean;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt: Date;
}
