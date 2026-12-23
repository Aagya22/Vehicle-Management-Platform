import { BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

export const documentUploadInterceptor = FileInterceptor('file', {
    limits: {
        fileSize: 5 * 1024 * 1024,
    },
    fileFilter: (req, file, callback) => {
        if (
            !file.mimetype.match(
                /^(image\/(jpeg|jpg|png|webp)|application\/pdf)$/,
            )
        ) {
            return callback(
                new BadRequestException(
                    'Only JPEG, PNG, WebP images and PDF files are allowed',
                ),
                false,
            );
        }

        callback(null, true);
    },
});
