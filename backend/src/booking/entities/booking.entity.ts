import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    OneToOne,
    JoinColumn,
    Index,
    Check,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { Vehicle } from '../../vehicles/entities/vehicle.entity.js';
import { BookingStatus } from '../enums/booking-status.enum.js';
import { Review } from '../../reviews/entities/review.entity.js';

@Entity('bookings')
@Check('CHK_bookings_date_range', '"pickupDateTime" < "returnDateTime"')
@Check('CHK_bookings_total_days', '"totalDays" >= 1')
@Check('CHK_bookings_total_price', '"totalPrice" >= 0')
@Index('IDX_bookings_vehicle_availability', [
    'vehicleId',
    'status',
    'pickupDateTime',
    'returnDateTime',
])
export class Booking {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ManyToOne(
        () => User,
        (user) => user.bookings,
        { onDelete: 'RESTRICT' },
    )
    @JoinColumn({ name: 'customerId' })
    customer: Relation<User>;

    @Index('IDX_bookings_customerId')
    @Column({ type: 'uuid' })
    customerId: string;

    @ManyToOne(
        () => Vehicle,
        (vehicle) => vehicle.bookings,
        { onDelete: 'RESTRICT' },
    )
    @JoinColumn({ name: 'vehicleId' })
    vehicle: Relation<Vehicle>;

    @Index('IDX_bookings_vehicleId')
    @Column({ type: 'uuid' })
    vehicleId: string;

    @OneToOne(
        () => Review,
        (review) => review.booking,
    )
    review: Relation<Review | null>;

    @Column({ type: 'varchar', length: 255 })
    pickupLocation: string;

    @Column({ type: 'varchar', length: 255 })
    dropOffLocation: string;

    @Column({ type: 'varchar', length: 255, nullable: true })
    pickupAddress: string | null;

    @Column({ type: 'double precision', nullable: true })
    pickupLatitude: number | null;

    @Column({ type: 'double precision', nullable: true })
    pickupLongitude: number | null;

    @Column({ type: 'varchar', length: 255, nullable: true })
    dropoffAddress: string | null;

    @Column({ type: 'double precision', nullable: true })
    dropoffLatitude: number | null;

    @Column({ type: 'double precision', nullable: true })
    dropoffLongitude: number | null;

    @Column({ type: 'timestamptz' })
    pickupDateTime: Date;

    @Column({ type: 'timestamptz' })
    returnDateTime: Date;

    @Index('IDX_bookings_status')
    @Column({
        type: 'enum',
        enum: BookingStatus,
        default: BookingStatus.PENDING,
    })
    status: BookingStatus;

    @Column({ type: 'decimal', precision: 12, scale: 2 })
    dailyPriceSnapshot: string;

    @Column({ type: 'int' })
    totalDays: number;

    @Column({ type: 'decimal', precision: 12, scale: 2 })
    totalPrice: string;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt: Date;
}
