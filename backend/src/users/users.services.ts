
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { UsersRepository } from './repositories/user.repository.js';
import { User } from './entities/user.entity.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly cloudinaryService: CloudinaryService,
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

  findByResetPasswordToken(token: string): Promise<User | null> {
    return this.usersRepository.findByResetPasswordToken(token);
  }

  update(user: User, userData: Partial<User>): Promise<User> {
    return this.usersRepository.update(user, userData);
  }

  deleteById(id: string): Promise<void> {
    return this.usersRepository.deleteById(id);
  }

  // Return only safe profile fields.
  private toProfileResponse(user: User) {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      profilePictureUrl: user.profilePictureUrl,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  // GET /users/me
  async getProfile(userId: string) {
    const user = await this.usersRepository.findById(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      message: 'Profile retrieved successfully',
      user: this.toProfileResponse(user),
    };
  }

  // PATCH /users/me
  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ) {
    const user = await this.usersRepository.findById(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const fullName = dto.fullName.trim();

    if (!fullName) {
      throw new BadRequestException(
        'Full name cannot be empty',
      );
    }

    const updatedUser = await this.usersRepository.update(
      user,
      { fullName },
    );

    return {
      message: 'Profile updated successfully',
      user: this.toProfileResponse(updatedUser),
    };
  }

  // POST /users/me/profile-picture
  async uploadProfilePicture(
    userId: string,
    file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException(
        'Profile picture is required',
      );
    }

    const user = await this.usersRepository.findById(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const oldPublicId = user.profilePicturePublicId;

    const uploadedImage = await this.cloudinaryService.uploadImage(
      file,
      'vehicle-management-platform/profiles',
    );

    let updatedUser: User;

    try {
      updatedUser = await this.usersRepository.update(user, {
        profilePictureUrl: uploadedImage.secure_url,
        profilePicturePublicId: uploadedImage.public_id,
      });
    } catch (error) {
      // Remove the newly uploaded image if saving to the database fails.
      try {
        await this.cloudinaryService.deleteImage(
          uploadedImage.public_id,
        );
      } catch {
      }

      throw error;
    }

    // Delete the previous picture after the new one is saved.
    if (oldPublicId && oldPublicId !== uploadedImage.public_id) {
      try {
        await this.cloudinaryService.deleteImage(oldPublicId);
      } catch {
      }
    }

    return {
      message: 'Profile picture uploaded successfully',
      user: this.toProfileResponse(updatedUser),
    };
  }

  // DELETE/users/me/profile-picture
  async removeProfilePicture(userId: string) {
    const user = await this.usersRepository.findById(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const oldPublicId = user.profilePicturePublicId;

    const updatedUser = await this.usersRepository.update(user, {
      profilePictureUrl: null,
      profilePicturePublicId: null,
    });

    if (oldPublicId) {
      try {
        await this.cloudinaryService.deleteImage(oldPublicId);
      } catch {

      }
    }

    return {
      message: 'Profile picture removed successfully',
      user: this.toProfileResponse(updatedUser),
    };
  }
}
