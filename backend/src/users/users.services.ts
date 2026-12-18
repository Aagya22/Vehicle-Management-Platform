import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

import { UsersRepository } from './repositories/user.repository.js';
import { User } from './entities/user.entity.js';
import { UserRole } from './enums/user-role.enum.js';
import { RefreshToken } from '../auth/entities/refresh-token.entity.js';
import type { UserQueryDto } from './dto/user-query.dto.js';

export interface SafeUserResponse {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,

    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
  ) {}

  findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findByEmail(email);
  }

  findById(id: string): Promise<User | null> {
    return this.usersRepository.findById(id);
  }

  create(userData: Partial<User>): Promise<User> {
    return this.usersRepository.create(userData);
  }

  // Password management (Nirjal)

  findByResetPasswordToken(token: string): Promise<User | null> {
    return this.usersRepository.findByResetPasswordToken(token);
  }

  update(user: User, userData: Partial<User>): Promise<User> {
    return this.usersRepository.update(user, userData);
  }

  deleteById(id: string): Promise<void> {
    return this.usersRepository.deleteById(id);
  }

  async findAllUsers(query: UserQueryDto): Promise<{
    data: SafeUserResponse[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const [users, total] = await this.usersRepository.findAllPaginated(
      query.page,
      query.limit,
      query.role,
    );

    return {
      data: users.map((user) => this.toSafeUser(user)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async findUserByIdOrThrow(id: string): Promise<SafeUserResponse> {
    const user = await this.usersRepository.findById(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.toSafeUser(user);
  }

  async updateUserRole(
    targetUserId: string,
    role: UserRole,
    actingAdminId: string,
  ): Promise<{
    message: string;
    user: SafeUserResponse;
  }> {
    if (targetUserId === actingAdminId) {
      throw new ForbiddenException('You cannot change your own role');
    }

    const user = await this.usersRepository.findById(targetUserId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const roleChanged = user.role !== role;

    const updatedUser = roleChanged
      ? await this.usersRepository.update(user, { role })
      : user;

    if (roleChanged) {
      await this.refreshTokenRepository.update(
        {
          user: { id: user.id },
          revokedAt: IsNull(),
        },
        {
          revokedAt: new Date(),
        },
      );
    }

    return {
      message: 'User role updated successfully',
      user: this.toSafeUser(updatedUser),
    };
  }

  async deleteUserByAdmin(
    targetUserId: string,
    actingAdminId: string,
  ): Promise<{ message: string }> {
    if (targetUserId === actingAdminId) {
      throw new BadRequestException('You cannot delete your own account here');
    }

    const user = await this.usersRepository.findById(targetUserId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.usersRepository.deleteById(targetUserId);

    return {
      message: 'User deleted successfully',
    };
  }

  private toSafeUser(user: User): SafeUserResponse {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
