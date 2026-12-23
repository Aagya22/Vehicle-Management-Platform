import {
    BadRequestException,
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
    Req,
    Res,
    StreamableFile,
    UnauthorizedException,
    UploadedFile,
    UseGuards,
    UseInterceptors,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { DocumentsService } from './documents.service.js';
import { VerificationService } from './verification.service.js';
import { documentUploadInterceptor } from './interceptors/document-upload.interceptor.js';

import { UploadDocumentDto } from './dto/request/upload-document.dto.js';
import { RejectDocumentDto } from './dto/request/reject-document.dto.js';
import { DocumentQueryDto } from './dto/request/document-query.dto.js';

interface AuthenticatedUser {
    id?: string;
    sub?: string;
    email?: string;
    role?: UserRole;
}

interface AuthenticatedRequest extends Request {
    user?: AuthenticatedUser;
}

@Controller('documents')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DocumentsController {
    constructor(
        private readonly documentsService: DocumentsService,
        private readonly verificationService: VerificationService,
    ) { }

    @Post('upload')
    @Roles(UserRole.CUSTOMER, UserRole.OWNER)
    @UseInterceptors(documentUploadInterceptor)
    uploadDocument(
        @Req() req: AuthenticatedRequest,
        @Body() dto: UploadDocumentDto,
        @UploadedFile() file: Express.Multer.File,
    ) {
        if (!file) {
            throw new BadRequestException('Document file is required');
        }

        const userId = this.getAuthenticatedUserId(req);
        const userRole = this.getAuthenticatedUserRole(req);

        return this.documentsService.uploadDocument(dto, file, userId, userRole);
    }

    @Get('my')
    @Roles(UserRole.CUSTOMER, UserRole.OWNER)
    findMyDocuments(
        @Req() req: AuthenticatedRequest,
        @Query() query: DocumentQueryDto,
    ) {
        const userId = this.getAuthenticatedUserId(req);

        return this.documentsService.findMyDocuments(userId, query);
    }

    @Get('my/status')
    @Roles(UserRole.CUSTOMER, UserRole.OWNER)
    getMyVerificationStatus(@Req() req: AuthenticatedRequest) {
        const userId = this.getAuthenticatedUserId(req);
        const userRole = this.getAuthenticatedUserRole(req);

        return this.verificationService.getUserVerificationSummary(
            userId,
            userRole,
        );
    }

    @Get('my/:id')
    @Roles(UserRole.CUSTOMER, UserRole.OWNER)
    findMyDocumentById(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        const userId = this.getAuthenticatedUserId(req);

        return this.documentsService.findMyDocumentById(id, userId);
    }

    @Get('admin/pending')
    @Roles(UserRole.ADMIN)
    findPendingForAdmin(@Query() query: DocumentQueryDto) {
        return this.documentsService.findPendingForAdmin(query);
    }

    @Get('admin/:id/file')
    @Roles(UserRole.ADMIN)
    async viewDocumentFileForAdmin(
        @Param('id', ParseUUIDPipe) id: string,
        @Res({ passthrough: true }) res: Response,
    ): Promise<StreamableFile> {
        const { buffer, mimeType } =
            await this.documentsService.getDocumentFileForAdmin(id);

        res.set({
            'Content-Type': mimeType,
            'Content-Disposition': 'inline',
            'Cache-Control': 'private, no-store',
        });

        return new StreamableFile(buffer);
    }

    @Get('admin/:id')
    @Roles(UserRole.ADMIN)
    findOneForAdmin(@Param('id', ParseUUIDPipe) id: string) {
        return this.documentsService.findOneForAdmin(id);
    }

    @Patch('admin/:id/approve')
    @Roles(UserRole.ADMIN)
    approveDocument(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        const adminId = this.getAuthenticatedUserId(req);

        return this.documentsService.approveDocument(id, adminId);
    }

    @Patch('admin/:id/reject')
    @Roles(UserRole.ADMIN)
    rejectDocument(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: RejectDocumentDto,
    ) {
        const adminId = this.getAuthenticatedUserId(req);

        return this.documentsService.rejectDocument(id, adminId, dto);
    }

    @Delete(':id')
    @Roles(UserRole.CUSTOMER, UserRole.OWNER)
    deleteMyDocument(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        const userId = this.getAuthenticatedUserId(req);

        return this.documentsService.deleteMyDocument(id, userId);
    }

    private getAuthenticatedUserId(req: AuthenticatedRequest): string {
        const userId = req.user?.id ?? req.user?.sub;

        if (!userId) {
            throw new UnauthorizedException('Authenticated user ID is missing');
        }

        return userId;
    }

    private getAuthenticatedUserRole(req: AuthenticatedRequest): UserRole {
        if (!req.user?.role) {
            throw new UnauthorizedException(
                'Authenticated user role is missing',
            );
        }

        return req.user.role;
    }
}
