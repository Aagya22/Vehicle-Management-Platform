import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import nodemailer from 'nodemailer';

import { UsersService } from '../users/users.services.js';
import { RefreshTokensRepository } from './repositories/refresh-token.repository.js';
import { RefreshToken } from './entities/refresh-token.entity.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { DeleteAccountDto } from './dto/delete-account.dto.js';

@Injectable()
export class AuthService {
  private readonly mailTransporter: ReturnType<
    typeof nodemailer.createTransport
  >;

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly refreshTokensRepository: RefreshTokensRepository,

    // Used only by the password-management helper
    @InjectRepository(RefreshToken)
    private readonly refreshTokenOrmRepository: Repository<RefreshToken>,
  ) {
    this.mailTransporter = nodemailer.createTransport({
      host: this.configService.getOrThrow<string>('SMTP_HOST'),
      port: Number(this.configService.get<string>('SMTP_PORT') ?? 587),
      secure: Number(this.configService.get<string>('SMTP_PORT')) === 465,
      auth: {
        user: this.configService.getOrThrow<string>('SMTP_USER'),
        pass: this.configService.getOrThrow<string>('SMTP_PASS'),
      },
    });
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  // ==========================================
  // Existing code (Aagya) - unchanged
  // ==========================================

  // Generate access and refresh tokens (role is included in both)
  private async generateTokens(user: {
    id: string;
    email: string;
    fullName: string;
    role: UserRole;
  }) {
    const accessSecret =
      this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');

    const refreshSecret =
      this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');

    const accessExpiresIn =
      this.configService.get<string>('JWT_ACCESS_EXPIRES_IN') ?? '15m';

    const refreshExpiresIn =
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '7d';

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: accessSecret,
      expiresIn: accessExpiresIn as JwtSignOptions['expiresIn'],
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: refreshSecret,
      expiresIn: refreshExpiresIn as JwtSignOptions['expiresIn'],
    });

    const decoded = this.jwtService.decode(refreshToken) as {
      exp?: number;
    } | null;

    if (!decoded?.exp) {
      throw new Error('Could not determine refresh token expiration');
    }

    await this.refreshTokensRepository.create({
      tokenHash: this.hashToken(refreshToken),
      expiresAt: new Date(decoded.exp * 1000),
      user: { id: user.id } as any,
    });

    return {
      accessToken,
      refreshToken,
    };
  }

  // Register
  async register(registerDto: RegisterDto) {
    const email = registerDto.email.trim().toLowerCase();

    const existingUser = await this.usersService.findByEmail(email);

    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(registerDto.password, 12);

    // Public registration is ALWAYS a customer.
    // Never read a role from the request.
    const user = await this.usersService.create({
      fullName: registerDto.fullName.trim(),
      email,
      passwordHash,
      role: UserRole.CUSTOMER,
    });

    const tokens = await this.generateTokens(user);

    return {
      message: 'Registration successful',
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
      },
      ...tokens,
    };
  }

  // Login
  async login(loginDto: LoginDto) {
    const email = loginDto.email.trim().toLowerCase();

    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = await this.generateTokens(user);

    return {
      message: 'Login successful',
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
      },
      ...tokens,
    };
  }

  // Refresh and rotate tokens
  async refresh(rawToken: string) {
    let payload: { sub: string; email: string };

    try {
      payload = await this.jwtService.verifyAsync(rawToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const tokenHash = this.hashToken(rawToken);

    const storedToken =
      await this.refreshTokensRepository.findByHash(tokenHash);

    if (
      !storedToken ||
      storedToken.revokedAt ||
      storedToken.expiresAt <= new Date() ||
      storedToken.user.id !== payload.sub
    ) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Revoke the old refresh token before issuing another
    const revoked = await this.refreshTokensRepository.revokeIfActive(
      storedToken.id,
    );

    if (!revoked) {
      throw new UnauthorizedException('Refresh token has already been used');
    }

    const tokens = await this.generateTokens(storedToken.user);

    return {
      message: 'Token refreshed successfully',
      ...tokens,
    };
  }

  // Logout
  async logout(rawToken: string) {
    const tokenHash = this.hashToken(rawToken);

    await this.refreshTokensRepository.revokeByHash(tokenHash);

    return {
      message: 'Logout successful',
    };
  }

  // ==========================================
  // Password management (Nirjal)
  // ==========================================

  // 1. FORGOT PASSWORD
  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.usersService.findByEmail(dto.email);

    const message =
      'If an account with that email exists, a password reset link has been sent.';

    // Same response whether the email exists or not
    if (!user) {
      return { message };
    }

    const resetToken = randomBytes(32).toString('hex');

    // Only the hash is saved in the database
    const hashedToken = this.hashToken(resetToken);

    // Token expires after 15 minutes
    const expirationTime = new Date(Date.now() + 15 * 60 * 1000);

    await this.usersService.update(user, {
      resetPasswordToken: hashedToken,
      resetPasswordExpires: expirationTime,
    });

    const frontendUrl = new URL(
      this.configService.getOrThrow<string>('FRONTEND_RESET_PASSWORD_URL'),
    );

    frontendUrl.searchParams.set('token', resetToken);

    try {
      await this.mailTransporter.sendMail({
        from: this.configService.getOrThrow<string>('SMTP_FROM'),
        to: user.email,
        subject: 'Password Reset Request',
        html: `
          <h2>Password Reset Request</h2>
          <p>Hello ${user.fullName},</p>
          <p>We received a request to reset your password.</p>
          <p>Click the link below to create a new password:</p>
          <a href="${frontendUrl.toString()}">Reset My Password</a>
          <p>This link will expire in 15 minutes.</p>
          <p>If you did not request this, please ignore this email.</p>
        `,
      });
    } catch (error) {
    console.error('PASSWORD RESET EMAIL ERROR:', error);

    throw new ServiceUnavailableException(
      'Unable to send the password reset email. Please try again later.',
     );

    }

    return { message };
  }

  // 2. RESET PASSWORD
  async resetPassword(dto: ResetPasswordDto) {
    const hashedToken = this.hashToken(dto.token);

    const user =
      await this.usersService.findByResetPasswordToken(hashedToken);

    if (!user || !user.resetPasswordExpires) {
      throw new BadRequestException(
        'Invalid or expired password reset token.',
      );
    }

    if (user.resetPasswordExpires <= new Date()) {
      throw new BadRequestException(
        'Invalid or expired password reset token.',
      );
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 12);

    await this.usersService.update(user, {
      passwordHash: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpires: null,
    });

    await this.revokeAllRefreshTokens(user.id);

    return {
      message: 'Password has been reset successfully.',
    };
  }

  // 3. CHANGE PASSWORD
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.usersService.findById(userId);

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.currentPassword,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect.');
    }

    const isSamePassword = await bcrypt.compare(
      dto.newPassword,
      user.passwordHash,
    );

    if (isSamePassword) {
      throw new BadRequestException(
        'New password must be different from the current password.',
      );
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 12);

    await this.usersService.update(user, {
      passwordHash: hashedPassword,
    });

    await this.revokeAllRefreshTokens(userId);

    return {
      message: 'Password changed successfully.',
    };
  }

  // 4. DELETE ACCOUNT
  async deleteAccount(userId: string, dto: DeleteAccountDto) {
    const user = await this.usersService.findById(userId);

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.currentPassword,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect.');
    }

    // Related refresh tokens are deleted through CASCADE
    await this.usersService.deleteById(userId);

    return {
      message: 'Account deleted successfully.',
    };
  }

  // Helper: revoke all active refresh tokens of a user
  private async revokeAllRefreshTokens(userId: string): Promise<void> {
    await this.refreshTokenOrmRepository.update(
      {
        user: { id: userId },
        revokedAt: IsNull(),
      },
      {
        revokedAt: new Date(),
      },
    );
  }
}