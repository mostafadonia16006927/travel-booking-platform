
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { NotFoundException } from '@nestjs/common';


import {
  Report,
  ReportDocument,
  ReportStatus,
} from './schemas/report.schema';
import { CreateReportDto } from './dto/create-report.dto';

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(Report.name)
    private readonly reportModel: Model<ReportDocument>,
  ) {}

  async createReport(
    reporterId: string,
    dto: CreateReportDto,
  ): Promise<ReportDocument> {
    if (!Types.ObjectId.isValid(reporterId)) {
      throw new BadRequestException('Invalid reporter ID.');
    }

    if (!Types.ObjectId.isValid(dto.contentId)) {
      throw new BadRequestException('Invalid content ID.');
    }

    try {
      const report = new this.reportModel({
        reporterId: new Types.ObjectId(reporterId),
        contentType: dto.contentType,
        contentId: new Types.ObjectId(dto.contentId),
        reason: dto.reason.trim(),
        status: ReportStatus.Open,
      });

      return await report.save();
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'You have already reported this content.',
        );
      }

      throw error;
    }
  }

  async findOpenReports() {
    return this.reportModel
      .find({ status: ReportStatus.Open })
      .sort({ createdAt: -1 })
      .exec();
  }

  async findById(reportId: string) {
    if (!Types.ObjectId.isValid(reportId)) {
      return null;
    }

    return this.reportModel
      .findById(reportId)
      .exec();
  }
    async resolveReport(reportId: string, status: ReportStatus, adminId: string) {
    if (!Types.ObjectId.isValid(reportId)) {
      throw new BadRequestException('Invalid report ID.');
    }
    if (!Types.ObjectId.isValid(adminId)) {
      throw new BadRequestException('Invalid admin ID.');
    }

    const report = await this.reportModel.findByIdAndUpdate(
      reportId,
      {
        $set: {
          status,
          resolvedBy: new Types.ObjectId(adminId),
          resolvedAt: new Date(),
        },
      },
      { new: true },
    ).exec();

    if (!report) {
      throw new NotFoundException('Report not found.');
    }

    return report;
  }
}
