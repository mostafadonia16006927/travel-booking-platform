import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { Types, isObjectIdOrHexString } from 'mongoose';

@Injectable()
export class BlogIdPipe implements PipeTransform<string, Types.ObjectId> {
  transform(value: string): Types.ObjectId {
    if (!isObjectIdOrHexString(value))
      throw new BadRequestException('Invalid ID');
    return new Types.ObjectId(value);
  }
}
