import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { Itinerary, ItineraryDocument } from './schemas/itinerary.schema';
import { CreateItineraryDto } from './dto/create-itinerary.dto';
import { UpdateItineraryDto } from './dto/update-itinerary.dto';

@Injectable()
export class ItinerariesService {
  constructor(
    @InjectModel(Itinerary.name)
    private readonly itineraryModel: Model<ItineraryDocument>,
  ) {}

  private validateUserId(userId: string): Types.ObjectId {
    if (!isValidObjectId(userId)) {
      throw new ForbiddenException('Invalid authenticated user.');
    }
    return new Types.ObjectId(userId);
  }

  private validateItineraryId(itineraryId: string): void {
    if (!isValidObjectId(itineraryId)) {
      throw new BadRequestException('Invalid itinerary ID.');
    }
  }

  async create(userId: string, dto: CreateItineraryDto) {
    const ownerId = this.validateUserId(userId);

    return this.itineraryModel.create({
      ownerId,
      title: dto.title,
      countries: dto.countries,
      startDate: new Date(dto.startDate),
      visibility: 'private',
    });
  }

  async findMine(userId: string) {
    const ownerId = this.validateUserId(userId);

    return this.itineraryModel
      .find({ ownerId })
      .sort({ updatedAt: -1 })
      .exec();
  }

  async findOne(userId: string, itineraryId: string) {
    const ownerId = this.validateUserId(userId);
    this.validateItineraryId(itineraryId);

    const itinerary = await this.itineraryModel.findById(itineraryId).exec();

    if (!itinerary) {
      throw new NotFoundException('Itinerary not found.');
    }

    if (!itinerary.ownerId.equals(ownerId)) {
      throw new ForbiddenException('You cannot access this itinerary.');
    }

    return itinerary;
  }

  async update(
    userId: string,
    itineraryId: string,
    dto: UpdateItineraryDto,
  ) {
    const itinerary = await this.findOne(userId, itineraryId);

    if (dto.title !== undefined) itinerary.title = dto.title;
    if (dto.countries !== undefined) itinerary.countries = dto.countries;
    if (dto.startDate !== undefined) {
      itinerary.startDate = new Date(dto.startDate);
    }

    return itinerary.save();
  }

  async remove(userId: string, itineraryId: string) {
    const itinerary = await this.findOne(userId, itineraryId);
    await itinerary.deleteOne();

    return { message: 'Itinerary deleted successfully.' };
  }
}


