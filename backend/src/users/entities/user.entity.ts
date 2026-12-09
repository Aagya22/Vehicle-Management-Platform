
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
import { Vehicle } from '../../vehicles/entities/vehicle.entity.js';
import { Booking } from '../../booking/entities/booking.entity.js';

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
}
