import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { Types } from 'mongoose';

/** GEN-05: every list is paginated with a page size of 10. */
export const PAGE_SIZE = 10;

export function paginate<T>(items: T[], page?: number | string) {
  const current = Math.max(1, Math.floor(Number(page)) || 1);
  const total = items.length;
  return {
    data: items.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE),
    meta: { page: current, pageSize: PAGE_SIZE, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) },
  };
}

export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function oid(id: string): Types.ObjectId {
  return new Types.ObjectId(id);
}

/** Rejects ids that are not 24-character hex strings with a clean 400 instead of a crash. */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)) {
      throw new BadRequestException('Invalid id');
    }
    return value;
  }
}