
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

import { ReportContentType } from '../schemas/report.schema';

export class CreateReportDto {
  @ApiProperty({
    enum: ReportContentType,
    example: ReportContentType.Post,
  })
  @IsEnum(ReportContentType)
  contentType: ReportContentType;

  @ApiProperty({
    example: '672a12345678901234567890',
  })
  @IsMongoId()
  contentId: string;

  @ApiProperty({
    example: 'This content is inappropriate.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  reason: string;
}
