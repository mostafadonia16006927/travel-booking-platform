import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

export interface UploadedImage {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

@Injectable()
export class UploadsService {
  private readonly maxFileSize = 5 * 1024 * 1024;
  private readonly allowedTypes = new Set(['image/jpeg', 'image/png']);

  private detectImageType(buffer: Buffer): 'image/jpeg' | 'image/png' | null {
    if (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      return 'image/jpeg';
    }

    if (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      )
    ) {
      return 'image/png';
    }

    return null;
  }

  async saveImage(file: UploadedImage) {
    if (!file?.buffer) {
      throw new BadRequestException('An image file is required.');
    }

    if (file.size > this.maxFileSize) {
      throw new BadRequestException('Image size must not exceed 5 MB.');
    }

    const detectedType = this.detectImageType(file.buffer);

    if (
      !detectedType ||
      !this.allowedTypes.has(file.mimetype) ||
      detectedType !== file.mimetype
    ) {
      throw new BadRequestException('Only valid JPG and PNG images are allowed.');
    }

    const extension = extname(file.originalname).toLowerCase();
    const validExtension =
      detectedType === 'image/jpeg'
        ? ['.jpg', '.jpeg'].includes(extension)
        : extension === '.png';

    if (!validExtension) {
      throw new BadRequestException('The file extension does not match its image type.');
    }

    const filename = `${randomUUID()}${detectedType === 'image/jpeg' ? '.jpg' : '.png'}`;
    const uploadDirectory = join(process.cwd(), 'uploads');

    try {
      await mkdir(uploadDirectory, { recursive: true });
      await writeFile(join(uploadDirectory, filename), file.buffer, { flag: 'wx' });
    } catch {
      throw new InternalServerErrorException('Could not save the image.');
    }

    return {
      filename,
      url: `/uploads/${filename}`,
      size: file.size,
      mimetype: detectedType,
    };
  }
  async deleteImage(filename: string): Promise<void> {
    if (!/^[0-9a-f-]{36}\.(jpg|png)$/i.test(filename)) {
      throw new BadRequestException('Invalid image filename.');
    }

    const filePath = join(process.cwd(), 'uploads', filename);

    try {
      await unlink(filePath);
    } catch (error: any) {
      if (error?.code !== 'ENOENT') {
        throw new InternalServerErrorException('Could not delete the image.');
      }
    }
  }
}

