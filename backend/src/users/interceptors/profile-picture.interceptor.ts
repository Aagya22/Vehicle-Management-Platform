
import { BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

export const ProfilePictureInterceptor = FileInterceptor(
  'profilePicture',
  {
    limits: {
      fileSize: 5 * 1024 * 1024,
    },
    fileFilter: (req, file, callback) => {
      if (!file.mimetype.match(/^image\/(jpeg|png|webp)$/)) {
        return callback(
          new BadRequestException(
            'Only JPEG, PNG, and WebP images are allowed',
          ),
          false,
        );
      }

      callback(null, true);
    },
  },
);
