import {
    BadRequestException,
    Injectable,
    InternalServerErrorException,
    NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { randomUUID } from 'crypto';
import { mkdir, readFile, unlink, writeFile } from 'fs/promises';
import path from 'path';

import type {
    DocumentStorageProvider,
    StoredDocumentResult,
} from './document-storage.interface.js';

interface DetectedFileType {
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';
    extension: 'jpg' | 'png' | 'webp' | 'pdf';
}

const PNG_SIGNATURE = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

const MAX_DOCUMENT_SIZE_BYTES = 5 * 1024 * 1024;

@Injectable()
export class DocumentStorageService implements DocumentStorageProvider {
    private readonly driver: 'local' | 'cloudinary';
    private readonly localBaseDir: string;

    constructor(private readonly configService: ConfigService) {
        const configuredDriver =
            this.configService.get<string>('DOCUMENT_STORAGE_DRIVER') ?? 'local';
        this.driver =
            configuredDriver === 'cloudinary' ? 'cloudinary' : 'local';

        const configuredPath = this.configService.get<string>(
            'DOCUMENT_STORAGE_PATH',
        );
        this.localBaseDir = configuredPath
            ? path.resolve(configuredPath)
            : path.resolve(process.cwd(), 'private-storage', 'documents');

        if (this.driver === 'cloudinary') {
            cloudinary.config({
                cloud_name: this.configService.getOrThrow<string>(
                    'CLOUDINARY_CLOUD_NAME',
                ),
                api_key: this.configService.getOrThrow<string>(
                    'CLOUDINARY_API_KEY',
                ),
                api_secret: this.configService.getOrThrow<string>(
                    'CLOUDINARY_API_SECRET',
                ),
            });
        }
    }

    async savePrivateDocument(
        file: Express.Multer.File,
    ): Promise<StoredDocumentResult> {
        if (!file || !file.buffer || file.buffer.length === 0) {
            throw new BadRequestException('Document file is required');
        }

        if (file.size > MAX_DOCUMENT_SIZE_BYTES || file.buffer.length > MAX_DOCUMENT_SIZE_BYTES) {
            throw new BadRequestException(
                'Document file size must not exceed 5 MB',
            );
        }

        const detected = this.detectAndVerifyFileType(
            file.buffer,
            file.mimetype,
        );

        const uniqueId = randomUUID();

        if (this.driver === 'cloudinary') {
            return this.uploadAuthenticatedToCloudinary(
                file.buffer,
                detected,
                uniqueId,
            );
        }

        return this.saveToPrivateDisk(file.buffer, detected, uniqueId);
    }

    async readPrivateDocument(
        storageProvider: string,
        storageKey: string,
    ): Promise<Buffer> {
        if (storageProvider === 'local') {
            const targetPath = this.resolveSafeLocalPath(storageKey);

            try {
                return await readFile(targetPath);
            } catch {
                throw new NotFoundException(
                    'Stored document file could not be found',
                );
            }
        }

        if (storageProvider === 'cloudinary') {
            const signedUrl = this.getSignedAccessUrl(
                storageProvider,
                storageKey,
                120,
            );

            if (!signedUrl) {
                throw new InternalServerErrorException(
                    'Unable to generate signed document URL',
                );
            }

            const response = await fetch(signedUrl);

            if (!response.ok) {
                throw new NotFoundException(
                    'Stored document file could not be retrieved',
                );
            }

            const arrayBuffer = await response.arrayBuffer();
            return Buffer.from(arrayBuffer);
        }

        throw new InternalServerErrorException(
            'Unsupported document storage provider',
        );
    }

    async deletePrivateDocument(
        storageProvider: string,
        storageKey: string,
    ): Promise<void> {
        if (storageProvider === 'local') {
            const targetPath = this.resolveSafeLocalPath(storageKey);

            try {
                await unlink(targetPath);
            } catch {
                return;
            }

            return;
        }

        if (storageProvider === 'cloudinary') {
            const separatorIndex = storageKey.indexOf(':');
            if (separatorIndex === -1) {
                return;
            }

            const resourceType = storageKey.slice(0, separatorIndex);
            const fullPublicId = storageKey.slice(separatorIndex + 1);
            const dotIndex = fullPublicId.lastIndexOf('.');
            const publicId =
                dotIndex === -1 ? fullPublicId : fullPublicId.slice(0, dotIndex);

            try {
                await cloudinary.uploader.destroy(publicId, {
                    resource_type: resourceType === 'raw' ? 'raw' : 'image',
                    type: 'authenticated',
                });
            } catch {
                return;
            }
        }
    }

    getSignedAccessUrl(
        storageProvider: string,
        storageKey: string,
        ttlSeconds = 300,
    ): string | null {
        if (storageProvider !== 'cloudinary') {
            return null;
        }

        const separatorIndex = storageKey.indexOf(':');
        if (separatorIndex === -1) {
            return null;
        }

        const resourceType = storageKey.slice(0, separatorIndex);
        const fullPublicId = storageKey.slice(separatorIndex + 1);
        const dotIndex = fullPublicId.lastIndexOf('.');
        const publicId =
            dotIndex === -1 ? fullPublicId : fullPublicId.slice(0, dotIndex);
        const format =
            dotIndex === -1 ? '' : fullPublicId.slice(dotIndex + 1);

        const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;

        return cloudinary.utils.private_download_url(publicId, format, {
            resource_type: resourceType === 'raw' ? 'raw' : 'image',
            type: 'authenticated',
            expires_at: expiresAt,
        });
    }

    private detectAndVerifyFileType(
        buffer: Buffer,
        declaredMimeType: string,
    ): DetectedFileType {
        const normalizedMime =
            declaredMimeType === 'image/jpg' ? 'image/jpeg' : declaredMimeType;

        const detected = this.detectMagicBytes(buffer);

        if (!detected || detected.mimeType !== normalizedMime) {
            throw new BadRequestException(
                'Invalid document file content or MIME type. Allowed formats: JPEG, PNG, WebP, and PDF',
            );
        }

        return detected;
    }

    private detectMagicBytes(buffer: Buffer): DetectedFileType | null {
        if (
            buffer.length >= 3 &&
            buffer[0] === 0xff &&
            buffer[1] === 0xd8 &&
            buffer[2] === 0xff
        ) {
            return { mimeType: 'image/jpeg', extension: 'jpg' };
        }

        if (
            buffer.length >= 8 &&
            buffer.subarray(0, 8).equals(PNG_SIGNATURE)
        ) {
            return { mimeType: 'image/png', extension: 'png' };
        }

        if (
            buffer.length >= 12 &&
            buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
            buffer.subarray(8, 12).toString('ascii') === 'WEBP'
        ) {
            return { mimeType: 'image/webp', extension: 'webp' };
        }

        if (
            buffer.length >= 5 &&
            buffer.subarray(0, 5).toString('ascii') === '%PDF-'
        ) {
            return { mimeType: 'application/pdf', extension: 'pdf' };
        }

        return null;
    }

    private async saveToPrivateDisk(
        buffer: Buffer,
        detected: DetectedFileType,
        uniqueId: string,
    ): Promise<StoredDocumentResult> {
        const storageKey = `${uniqueId}.${detected.extension}`;
        const targetPath = this.resolveSafeLocalPath(storageKey);

        await mkdir(this.localBaseDir, { recursive: true });
        await writeFile(targetPath, buffer);

        return {
            storageProvider: 'local',
            storageKey,
            mimeType: detected.mimeType,
            fileSize: buffer.length,
        };
    }

    private resolveSafeLocalPath(storageKey: string): string {
        if (!/^[a-zA-Z0-9-]+\.(jpg|png|webp|pdf)$/.test(storageKey)) {
            throw new BadRequestException('Invalid document storage key');
        }

        const resolvedPath = path.resolve(this.localBaseDir, storageKey);
        const expectedPrefix = `${this.localBaseDir}${path.sep}`;

        if (!resolvedPath.startsWith(expectedPrefix)) {
            throw new BadRequestException('Invalid document storage path');
        }

        return resolvedPath;
    }

    private async uploadAuthenticatedToCloudinary(
        buffer: Buffer,
        detected: DetectedFileType,
        uniqueId: string,
    ): Promise<StoredDocumentResult> {
        const resourceType =
            detected.mimeType === 'application/pdf' ? 'raw' : 'image';

        const result = await new Promise<{ public_id: string }>(
            (resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    {
                        folder: 'vehicle-management-platform/documents',
                        public_id: uniqueId,
                        resource_type: resourceType,
                        type: 'authenticated',
                        access_mode: 'authenticated',
                    },
                    (error, uploadResult) => {
                        if (error) {
                            return reject(error);
                        }

                        if (!uploadResult) {
                            return reject(
                                new InternalServerErrorException(
                                    'Document upload failed',
                                ),
                            );
                        }

                        resolve(uploadResult);
                    },
                );

                uploadStream.end(buffer);
            },
        );

        return {
            storageProvider: 'cloudinary',
            storageKey: `${resourceType}:${result.public_id}.${detected.extension}`,
            mimeType: detected.mimeType,
            fileSize: buffer.length,
        };
    }
}
