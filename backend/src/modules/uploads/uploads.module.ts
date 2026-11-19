import { Module } from '@nestjs/common';
import { UploadsController } from './uploads.controller';
import { UploadsFilesController } from './uploads-files.controller';
import { UploadsService } from './uploads.service';

@Module({
  controllers: [UploadsController, UploadsFilesController],
  providers: [UploadsService],
  exports: [UploadsService],
})
export class UploadsModule {}
