import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { Itinerary, ItineraryDocument } from './schemas/itinerary.schema';
import { CreateItineraryDto } from './dto/create-itinerary.dto';
import { UpdateItineraryDto } from './dto/update-itinerary.dto';
import { UploadsService } from '../uploads/uploads.service';
import { EXCHANGE_RATES_SERVICE } from '../exchange-rates/exchange-rates.contract';
import type { ExchangeRatesServiceContract } from '../exchange-rates/exchange-rates.contract';
import { UsersService } from '../users/users.service';
import { HotelsService } from '../hotels/hotels.service';
import { FlightsService } from '../flights/flights.service';
import { SearchFlightsDto } from '../flights/dto/flight.dto';
import { CreateItineraryBudgetDto } from './dto/create-itinerary-budget.dto';
import { UpdateItineraryBudgetDto } from './dto/update-itinerary-budget.dto';
import { CreateItineraryTransportDto } from './dto/create-itinerary-transport.dto';
import { UpdateItineraryTransportDto } from './dto/update-itinerary-transport.dto';
import { CreateItineraryDayDto } from './dto/create-itinerary-day.dto';
import { UpdateItineraryDayDto } from './dto/update-itinerary-day.dto';
import { CreateItineraryActivityDto } from './dto/create-itinerary-activity.dto';
import { UpdateItineraryActivityDto } from './dto/update-itinerary-activity.dto';

@Injectable()
export class ItinerariesService {
  constructor(
    @InjectModel(Itinerary.name)
    private readonly itineraryModel: Model<ItineraryDocument>,
    private readonly uploadsService: UploadsService,
    @Inject(EXCHANGE_RATES_SERVICE)
    private readonly exchangeRates: ExchangeRatesServiceContract,
    private readonly usersService: UsersService,
    private readonly hotelsService: HotelsService,
  private readonly flightsService: FlightsService,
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

  private calculateDayDate(startDate: Date, dayIndex: number): Date {
    const date = new Date(startDate);
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() + dayIndex);
    return date;
  }

  private recalculateDayDates(itinerary: ItineraryDocument): void {
    itinerary.days.forEach((day, index) => {
      day.dayNumber = index + 1;
      day.date = this.calculateDayDate(itinerary.startDate, index);
    });
  }

  async create(userId: string, dto: CreateItineraryDto) {
    const ownerId = this.validateUserId(userId);

    return this.itineraryModel.create({
      ownerId,
      title: dto.title,
      countries: dto.countries,
      startDate: new Date(dto.startDate),
      visibility: 'private',
      days: [],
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
      this.recalculateDayDates(itinerary);
    }

    return itinerary.save();
  }

  async updateVisibility(userId: string, itineraryId: string, visibility: 'private' | 'public') {
    if (!['private', 'public'].includes(visibility)) {
      throw new BadRequestException('Visibility must be private or public.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    itinerary.visibility = visibility;
    return itinerary.save();
  }

  async findPublic() {
    return this.itineraryModel
      .find({ visibility: 'public' })
      .select('-__v')
      .sort({ updatedAt: -1 })
      .exec();
  }

  async findPublicOne(itineraryId: string) {
    this.validateItineraryId(itineraryId);

    const itinerary = await this.itineraryModel
      .findOne({ _id: itineraryId, visibility: 'public' })
      .select('-__v')
      .exec();

    if (!itinerary) {
      throw new NotFoundException('Public itinerary not found.');
    }

    return itinerary;
  }

  async clonePublic(userId: string, itineraryId: string) {
    const ownerId = this.validateUserId(userId);
    this.validateItineraryId(itineraryId);

    const source = await this.itineraryModel
      .findOne({ _id: itineraryId, visibility: 'public' })
      .exec();

    if (!source) {
      throw new NotFoundException('Public itinerary not found.');
    }

    const clone: any = source.toObject();
    const originalAuthorId = source.originalAuthorId ?? source.ownerId;

    delete clone._id;
    delete clone.__v;
    delete clone.createdAt;
    delete clone.updatedAt;

    for (const day of clone.days ?? []) {
      delete day._id;

      for (const activity of day.activities ?? []) {
        delete activity._id;
        for (const image of activity.images ?? []) {
          delete image._id;
        }
      }

      for (const budget of day.budgets ?? []) {
        delete budget._id;
      }

      for (const transport of day.transports ?? []) {
        delete transport._id;
      }
    }

    return this.itineraryModel.create({
      ...clone,
      ownerId,
      originalAuthorId,
      visibility: 'private',
    });
  }
  async remove(userId: string, itineraryId: string) {
    const itinerary = await this.findOne(userId, itineraryId);
    await itinerary.deleteOne();

    return { message: 'Itinerary deleted successfully.' };
  }

  async addDay(
    userId: string,
    itineraryId: string,
    dto: CreateItineraryDayDto,
  ) {
    const itinerary = await this.findOne(userId, itineraryId);

    if (itinerary.days.length >= 60) {
      throw new BadRequestException('An itinerary cannot exceed 60 days.');
    }

    const dayIndex = itinerary.days.length;

    itinerary.days.push({
      dayNumber: dayIndex + 1,
      date: this.calculateDayDate(itinerary.startDate, dayIndex),
      city: dto.city?.trim() || null,
      notes: dto.notes?.trim() || '',
    } as any);

    return itinerary.save();
  }

  async updateDay(
    userId: string,
    itineraryId: string,
    dayId: string,
    dto: UpdateItineraryDayDto,
  ) {
    if (!isValidObjectId(dayId)) {
      throw new BadRequestException('Invalid day ID.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    const day = (itinerary.days as any).id(dayId);

    if (!day) {
      throw new NotFoundException('Itinerary day not found.');
    }

    if (dto.city !== undefined) {
      day.city = dto.city.trim() || null;
    }

    if (dto.notes !== undefined) {
      day.notes = dto.notes.trim();
    }

    return itinerary.save();
  }
  async deleteDay(userId: string, itineraryId: string, dayId: string) {
    if (!isValidObjectId(dayId)) {
      throw new BadRequestException('Invalid day ID.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    const day = itinerary.days.find((item: any) => item._id?.toString() === dayId);

    if (!day) {
      throw new NotFoundException('Itinerary day not found.');
    }

    itinerary.days = itinerary.days.filter((item: any) => item._id?.toString() !== dayId);
    this.recalculateDayDates(itinerary);

    return itinerary.save();
  }

  async reorderDays(
    userId: string,
    itineraryId: string,
    dayIds: string[],
  ) {
    const itinerary = await this.findOne(userId, itineraryId);

    if (
      dayIds.length !== itinerary.days.length ||
      new Set(dayIds).size !== dayIds.length
    ) {
      throw new BadRequestException(
        'Provide every existing day ID exactly once.',
      );
    }

    const reorderedDays = dayIds.map((dayId) => {
      if (!isValidObjectId(dayId)) {
        throw new BadRequestException('Invalid day ID.');
      }

      const day = itinerary.days.find((item: any) => item._id?.toString() === dayId);

      if (!day) {
        throw new BadRequestException(
          'One or more day IDs do not belong to this itinerary.',
        );
      }

      return day;
    });

    itinerary.days = reorderedDays as any;
    this.recalculateDayDates(itinerary);

    return itinerary.save();
  }
  async addActivity(
    userId: string,
    itineraryId: string,
    dayId: string,
    dto: CreateItineraryActivityDto,
  ) {
    if (!isValidObjectId(dayId)) {
      throw new BadRequestException('Invalid day ID.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    const day = (itinerary.days as any).id(dayId);

    if (!day) {
      throw new NotFoundException('Itinerary day not found.');
    }

    day.activities.push({
      name: dto.name.trim(),
      description: dto.description?.trim() || '',
      time: dto.time?.trim() || null,
      cost: dto.cost ?? null,
      currency: dto.currency?.trim().toUpperCase() || null,
    });

    return itinerary.save();
  }

  async updateActivity(
    userId: string,
    itineraryId: string,
    dayId: string,
    activityId: string,
    dto: UpdateItineraryActivityDto,
  ) {
    if (!isValidObjectId(dayId) || !isValidObjectId(activityId)) {
      throw new BadRequestException('Invalid day or activity ID.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    const day = (itinerary.days as any).id(dayId);

    if (!day) {
      throw new NotFoundException('Itinerary day not found.');
    }

    const activity = (day.activities as any).id(activityId);

    if (!activity) {
      throw new NotFoundException('Activity not found.');
    }

    if (dto.name !== undefined) activity.name = dto.name.trim();
    if (dto.description !== undefined) {
      activity.description = dto.description.trim();
    }
    if (dto.time !== undefined) activity.time = dto.time.trim() || null;
    if (dto.cost !== undefined) activity.cost = dto.cost;
    if (dto.currency !== undefined) {
      activity.currency = dto.currency.trim().toUpperCase() || null;
    }

    return itinerary.save();
  }

  async deleteActivity(
    userId: string,
    itineraryId: string,
    dayId: string,
    activityId: string,
  ) {
    if (!isValidObjectId(dayId) || !isValidObjectId(activityId)) {
      throw new BadRequestException('Invalid day or activity ID.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    const day = (itinerary.days as any).id(dayId);

    if (!day) {
      throw new NotFoundException('Itinerary day not found.');
    }

    const activity = (day.activities as any).id(activityId);

    if (!activity) {
      throw new NotFoundException('Activity not found.');
    }

    (day.activities as any).pull(activityId);

    return itinerary.save();
  }
  async addActivityImage(
    userId: string,
    itineraryId: string,
    dayId: string,
    activityId: string,
    file: any,
  ) {
    if (!isValidObjectId(dayId) || !isValidObjectId(activityId)) {
      throw new BadRequestException('Invalid day or activity ID.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    const day = (itinerary.days as any).id(dayId);

    if (!day) throw new NotFoundException('Itinerary day not found.');

    const activity = (day.activities as any).id(activityId);

    if (!activity) throw new NotFoundException('Activity not found.');

    if (activity.images.length >= 5) {
      throw new BadRequestException(
        'An activity cannot have more than 5 images.',
      );
    }

    const uploaded = await this.uploadsService.saveImage(file);

    activity.images.push({
      filename: uploaded.filename,
      url: uploaded.url,
      mimetype: uploaded.mimetype,
      size: uploaded.size,
    });

    try {
      await itinerary.save();
    } catch (error) {
      await this.uploadsService.deleteImage(uploaded.filename);
      throw error;
    }

    return activity.images[activity.images.length - 1];
  }

  async removeActivityImage(
    userId: string,
    itineraryId: string,
    dayId: string,
    activityId: string,
    imageId: string,
  ) {
    if (
      !isValidObjectId(dayId) ||
      !isValidObjectId(activityId) ||
      !isValidObjectId(imageId)
    ) {
      throw new BadRequestException('Invalid day, activity, or image ID.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    const day = (itinerary.days as any).id(dayId);

    if (!day) throw new NotFoundException('Itinerary day not found.');

    const activity = (day.activities as any).id(activityId);

    if (!activity) throw new NotFoundException('Activity not found.');

    const image = (activity.images as any).id(imageId);

    if (!image) throw new NotFoundException('Activity image not found.');

    const filename = image.filename;
    (activity.images as any).pull(imageId);

    await itinerary.save();
    await this.uploadsService.deleteImage(filename);

    return { message: 'Activity image removed successfully.' };
  }
  async addBudget(
    userId: string,
    itineraryId: string,
    dayId: string,
    dto: CreateItineraryBudgetDto,
  ) {
    if (!isValidObjectId(dayId)) {
      throw new BadRequestException('Invalid day ID.');
    }

    const currency = dto.currency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new BadRequestException('Currency must be a 3-letter code.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    const day = (itinerary.days as any).id(dayId);

    if (!day) throw new NotFoundException('Itinerary day not found.');

    day.budgets.push({
      name: dto.name.trim(),
      category: dto.category,
      amount: dto.amount,
      currency,
    });

    await itinerary.save();
    return day.budgets[day.budgets.length - 1];
  }

  async updateBudget(
    userId: string,
    itineraryId: string,
    dayId: string,
    budgetId: string,
    dto: UpdateItineraryBudgetDto,
  ) {
    if (!isValidObjectId(dayId) || !isValidObjectId(budgetId)) {
      throw new BadRequestException('Invalid day or budget ID.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    const day = (itinerary.days as any).id(dayId);

    if (!day) throw new NotFoundException('Itinerary day not found.');

    const budget = (day.budgets as any).id(budgetId);

    if (!budget) throw new NotFoundException('Budget entry not found.');

    if (dto.name !== undefined) budget.name = dto.name.trim();
    if (dto.category !== undefined) budget.category = dto.category;
    if (dto.amount !== undefined) budget.amount = dto.amount;

    if (dto.currency !== undefined) {
      const currency = dto.currency.trim().toUpperCase();
      if (!/^[A-Z]{3}$/.test(currency)) {
        throw new BadRequestException('Currency must be a 3-letter code.');
      }
      budget.currency = currency;
    }

    await itinerary.save();
    return budget;
  }

  async deleteBudget(
    userId: string,
    itineraryId: string,
    dayId: string,
    budgetId: string,
  ) {
    if (!isValidObjectId(dayId) || !isValidObjectId(budgetId)) {
      throw new BadRequestException('Invalid day or budget ID.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    const day = (itinerary.days as any).id(dayId);

    if (!day) throw new NotFoundException('Itinerary day not found.');

    const budget = (day.budgets as any).id(budgetId);

    if (!budget) throw new NotFoundException('Budget entry not found.');

    (day.budgets as any).pull(budgetId);
    await itinerary.save();

    return { message: 'Budget entry deleted successfully.' };
  }

  async addTransport(
    userId: string,
    itineraryId: string,
    dayId: string,
    dto: CreateItineraryTransportDto,
  ) {
    if (!isValidObjectId(dayId)) {
      throw new BadRequestException('Invalid day ID.');
    }

    const currency = dto.currency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new BadRequestException('Currency must be a 3-letter code.');
    }

    const fromCity = dto.fromCity.trim();
    const toCity = dto.toCity.trim();

    if (!fromCity || !toCity) {
      throw new BadRequestException('Origin and destination cities are required.');
    }

    if (fromCity.toLowerCase() === toCity.toLowerCase()) {
      throw new BadRequestException('Origin and destination cities must differ.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    const day = (itinerary.days as any).id(dayId);

    if (!day) throw new NotFoundException('Itinerary day not found.');

    day.transports.push({
      mode: dto.mode,
      fromCity,
      toCity,
      amount: dto.amount,
      currency,
    });

    await itinerary.save();
    return day.transports[day.transports.length - 1];
  }

  async updateTransport(
    userId: string,
    itineraryId: string,
    dayId: string,
    transportId: string,
    dto: UpdateItineraryTransportDto,
  ) {
    if (!isValidObjectId(dayId) || !isValidObjectId(transportId)) {
      throw new BadRequestException('Invalid day or transport ID.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    const day = (itinerary.days as any).id(dayId);

    if (!day) throw new NotFoundException('Itinerary day not found.');

    const transport = (day.transports as any).id(transportId);

    if (!transport) {
      throw new NotFoundException('Transport entry not found.');
    }

    if (dto.mode !== undefined) transport.mode = dto.mode;
    if (dto.amount !== undefined) transport.amount = dto.amount;

    if (dto.fromCity !== undefined) {
      transport.fromCity = dto.fromCity.trim();
    }

    if (dto.toCity !== undefined) {
      transport.toCity = dto.toCity.trim();
    }

    if (dto.currency !== undefined) {
      const currency = dto.currency.trim().toUpperCase();
      if (!/^[A-Z]{3}$/.test(currency)) {
        throw new BadRequestException('Currency must be a 3-letter code.');
      }
      transport.currency = currency;
    }

    if (
      !transport.fromCity ||
      !transport.toCity ||
      transport.fromCity.toLowerCase() === transport.toCity.toLowerCase()
    ) {
      throw new BadRequestException('A valid, different origin and destination are required.');
    }

    await itinerary.save();
    return transport;
  }

  async deleteTransport(
    userId: string,
    itineraryId: string,
    dayId: string,
    transportId: string,
  ) {
    if (!isValidObjectId(dayId) || !isValidObjectId(transportId)) {
      throw new BadRequestException('Invalid day or transport ID.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    const day = (itinerary.days as any).id(dayId);

    if (!day) throw new NotFoundException('Itinerary day not found.');

    const transport = (day.transports as any).id(transportId);

    if (!transport) {
      throw new NotFoundException('Transport entry not found.');
    }

    (day.transports as any).pull(transportId);
    await itinerary.save();

    return { message: 'Transport entry deleted successfully.' };
  }
  async getBudgetSummary(
    userId: string,
    itineraryId: string,
    preferredCurrency?: string,
  ) {
    const itinerary = await this.findOne(userId, itineraryId);
    const user = await this.usersService.findById(userId);
    const targetCurrency = (user.preferredCurrency ?? 'EGP').trim().toUpperCase();

    const supportedCurrencies = this.exchangeRates.getSupportedCurrencies();

    if (!supportedCurrencies.includes(targetCurrency)) {
      throw new BadRequestException(
        `Unsupported preferred currency: ${targetCurrency}. Supported: ${supportedCurrencies.join(', ')}`,
      );
    }

    type BudgetAmount = {
      currency: string;
      category: string;
      amount: number;
    };

    const totalsByCurrency: Record<string, Record<string, number>> = {};
    const allAmounts: BudgetAmount[] = [];

    const addAmount = (
      target: Record<string, Record<string, number>>,
      currency: string,
      category: string,
      amount: number,
    ) => {
      if (!target[currency]) target[currency] = {};
      target[currency][category] =
        (target[currency][category] || 0) + amount;
    };

    const dayResults = itinerary.days.map((day: any) => {
      const dayAmounts: BudgetAmount[] = [];

      for (const budget of day.budgets || []) {
        dayAmounts.push({
          currency: String(budget.currency || '').toUpperCase(),
          category: budget.category,
          amount: Number(budget.amount),
        });
      }

      for (const transport of day.transports || []) {
        dayAmounts.push({
          currency: String(transport.currency || '').toUpperCase(),
          category: 'intercity_transport',
          amount: Number(transport.amount),
        });
      }

      for (const activity of day.activities || []) {
        if (activity.cost !== null && activity.cost !== undefined) {
          dayAmounts.push({
            currency: String(activity.currency || '').toUpperCase(),
            category: 'activities',
            amount: Number(activity.cost),
          });
        }
      }

      for (const entry of dayAmounts) {
        if (!entry.currency) {
          throw new BadRequestException(
            'An activity with a cost has no currency. Add its currency before converting the itinerary budget.',
          );
        }

        if (!Number.isFinite(entry.amount) || entry.amount < 0) {
          throw new BadRequestException(
            'An itinerary budget entry contains an invalid amount.',
          );
        }

        if (!supportedCurrencies.includes(entry.currency)) {
          throw new BadRequestException(
            `Unsupported budget currency: ${entry.currency}. Supported: ${supportedCurrencies.join(', ')}`,
          );
        }

        addAmount(
          totalsByCurrency,
          entry.currency,
          entry.category,
          entry.amount,
        );
        allAmounts.push(entry);
      }

      return {
        dayId: day._id,
        dayNumber: day.dayNumber,
        date: day.date,
        amounts: dayAmounts,
      };
    });

    // Fetch one conversion factor per distinct source currency.
    const currencies = [
      ...new Set([
        targetCurrency,
        ...allAmounts.map((entry) => entry.currency),
      ]),
    ];

    const conversionRates: Record<string, number> = {};
    let rateDate: string | null = null;

    for (const currency of currencies) {
      const result = await this.exchangeRates.convert(
        1,
        currency,
        targetCurrency,
      );

      if (rateDate !== null && rateDate !== result.rateDate) {
        throw new BadRequestException(
          'Exchange rates changed during conversion. Please retry the budget summary.',
        );
      }

      rateDate = result.rateDate;
      conversionRates[currency] = result.rate;
    }

    const convertedTotals: Record<string, number> = {};

    const addConverted = (
      target: Record<string, number>,
      category: string,
      amount: number,
      currency: string,
    ) => {
      target[category] =
        (target[category] || 0) +
        amount * conversionRates[currency];
    };

    const roundTotals = (totals: Record<string, number>) =>
      Object.fromEntries(
        Object.entries(totals).map(([category, amount]) => [
          category,
          Math.round(amount * 100) / 100,
        ]),
      );

    for (const entry of allAmounts) {
      addConverted(
        convertedTotals,
        entry.category,
        entry.amount,
        entry.currency,
      );
    }

    const days = dayResults.map((day) => {
      const dayConverted: Record<string, number> = {};

      for (const entry of day.amounts) {
        addConverted(
          dayConverted,
          entry.category,
          entry.amount,
          entry.currency,
        );
      }

      const dayOriginal: Record<string, Record<string, number>> = {};

      for (const entry of day.amounts) {
        addAmount(
          dayOriginal,
          entry.currency,
          entry.category,
          entry.amount,
        );
      }

      return {
        dayId: day.dayId,
        dayNumber: day.dayNumber,
        date: day.date,
        totalsByCurrency: dayOriginal,
        convertedTotals: roundTotals(dayConverted),
      };
    });

    return {
      itineraryId: itinerary._id,
      preferredCurrency: targetCurrency,
      rateDate,
      totalsByCurrency,
      convertedTotals: roundTotals(convertedTotals),
      days,
      note: 'Original amounts are preserved in totalsByCurrency. Converted totals include budgets, activity costs, and intercity transport.',
    };
  }
  async searchHotelsForDayGroup(
    userId: string,
    itineraryId: string,
    dayId: string,
    guests = 1,
    rooms = 1,
  ) {
    if (!Number.isInteger(guests) || guests < 1) {
      throw new BadRequestException('Guests must be at least 1.');
    }

    if (!Number.isInteger(rooms) || rooms < 1) {
      throw new BadRequestException('Rooms must be at least 1.');
    }

    const itinerary = await this.findOne(userId, itineraryId);

    const selectedIndex = itinerary.days.findIndex(
      (day) => String((day as unknown as { _id: Types.ObjectId })._id) === dayId,
    );

    if (selectedIndex === -1) {
      throw new NotFoundException('Itinerary day not found.');
    }

    const city = itinerary.days[selectedIndex].city?.trim();

    if (!city) {
      throw new BadRequestException(
        'The selected itinerary day must have a city.',
      );
    }

    const normalizedCity = city.toLowerCase();
    let firstIndex = selectedIndex;
    let lastIndex = selectedIndex;

    while (
      firstIndex > 0 &&
      itinerary.days[firstIndex - 1].city?.trim().toLowerCase() === normalizedCity
    ) {
      firstIndex--;
    }

    while (
      lastIndex < itinerary.days.length - 1 &&
      itinerary.days[lastIndex + 1].city?.trim().toLowerCase() === normalizedCity
    ) {
      lastIndex++;
    }

    const checkIn = new Date(itinerary.days[firstIndex].date)
      .toISOString()
      .slice(0, 10);

    const checkOutDate = new Date(itinerary.days[lastIndex].date);
    checkOutDate.setUTCDate(checkOutDate.getUTCDate() + 1);
    const checkOut = checkOutDate.toISOString().slice(0, 10);

    const hotels = await this.hotelsService.search({
      city,
      checkIn,
      checkOut,
      guests,
      rooms,
    });

    return {
      city,
      firstDay: itinerary.days[firstIndex].dayNumber,
      lastDay: itinerary.days[lastIndex].dayNumber,
      checkIn,
      checkOut,
      guests,
      rooms,
      hotels,
    };
  }

  async searchFlightsForItinerary(
    userId: string,
    itineraryId: string,
    body: {
      origin: string;
      tripType?: 'one_way' | 'round_trip';
      departureDate?: string;
      returnDate?: string;
      adults?: number;
      children?: number;
      infants?: number;
      cabinClass?: 'economy' | 'premium_economy' | 'business' | 'first';
    },
  ) {
    if (!body.origin?.trim()) {
      throw new BadRequestException('Origin airport is required.');
    }

    const tripType = body.tripType ?? 'one_way';
    if (tripType !== 'one_way' && tripType !== 'round_trip') {
      throw new BadRequestException('Trip type must be one_way or round_trip.');
    }

    const itinerary = await this.findOne(userId, itineraryId);
    if (!itinerary.days.length) {
      throw new BadRequestException('The itinerary has no days.');
    }

    const firstDay = itinerary.days[0];
    const lastDay = itinerary.days[itinerary.days.length - 1];
    const city = firstDay.city?.trim();
    if (!city) {
      throw new BadRequestException('The first itinerary day must have a city.');
    }

    const departureDate = body.departureDate ??
      new Date(firstDay.date).toISOString().slice(0, 10);
    const returnDate = tripType === 'round_trip'
      ? (body.returnDate ?? new Date(lastDay.date).toISOString().slice(0, 10))
      : undefined;

    const airports = await this.flightsService.searchAirports(undefined, city, 100);
    const destinations = airports.filter(
      (airport) => airport.code?.toUpperCase() !== body.origin.trim().toUpperCase(),
    );

    const results = await Promise.all(
      destinations.map(async (airport) => {
        const search = await this.flightsService.search({
          origin: body.origin,
          destination: airport.code,
          departureDate,
          ...(returnDate ? { returnDate } : {}),
          adults: body.adults ?? 1,
          children: body.children ?? 0,
          infants: body.infants ?? 0,
          ...(body.cabinClass ? { cabinClass: body.cabinClass } : {}),
        } as SearchFlightsDto);

        return { airport, ...search };
      }),
    );

    return {
      city,
      tripType,
      origin: body.origin,
      departureDate,
      ...(returnDate ? { returnDate } : {}),
      passengers: {
        adults: body.adults ?? 1,
        children: body.children ?? 0,
        infants: body.infants ?? 0,
      },
      destinations: results,
    };
  }

}