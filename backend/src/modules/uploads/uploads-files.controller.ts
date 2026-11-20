import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { createReadStream } from 'node:fs';
import { access } from 'node:fs/promises';
import { join } from 'node:path';

@Controller('uploads')
export class UploadsFilesController {
  @Get(':filename')
  async getImage(
    @Param('filename') filename: string,
    @Res() response: Response,
  ) {
    if (!/^[a-f0-9-]+\.(jpg|png)$/i.test(filename)) {
      throw new NotFoundException('Image not found.');
    }

    const filePath = join(process.cwd(), 'uploads', filename);

    try {
      await access(filePath);
    } catch {
      throw new NotFoundException('Image not found.');
    }

    response.setHeader(
      'Content-Type',
      filename.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg',
    );

    createReadStream(filePath).pipe(response);
  }
}
