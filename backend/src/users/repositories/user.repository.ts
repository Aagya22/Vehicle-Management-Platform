
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '../entities/user.entity.js';
import { UserRole } from '../enums/user-role.enum.js';

@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.repository.findOne({
      where: { email },
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.repository.findOne({
      where: { id },
    });
  }

  async findAllPaginated(
    page: number,
    limit: number,
    role?: UserRole,
  ): Promise<[User[], number]> {
    return this.repository.findAndCount({
      where: role !== undefined ? { role } : {},
      skip: (page - 1) * limit,
      take: limit,
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async create(userData: Partial<User>): Promise<User> {
    const user = this.repository.create(userData);
    return this.repository.save(user);
  }

  async findByResetPasswordToken(
    token: string,
  ): Promise<User | null> {
    return this.repository
      .createQueryBuilder('user')
      .addSelect('user.resetPasswordToken')
      .addSelect('user.resetPasswordExpires')
      .where('user.resetPasswordToken = :token', { token })
      .getOne();
  }

  async update(
    user: User,
    userData: Partial<User>,
  ): Promise<User> {
    const updatedUser = this.repository.merge(user, userData);
    return this.repository.save(updatedUser);
  }

  async deleteById(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
