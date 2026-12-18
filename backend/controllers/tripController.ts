import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { Destination } from '../models/Destination.js';
import { Trip } from '../models/Trip.js';

export const saveTripSchema = z.object({
  title: z.string().trim().min(2).max(140),
  destinationSlug: z.string().trim().min(1).max(80),
  destinationName: z.string().trim().min(1).max(80),
  originCity: z.string().trim().min(1).max(80).default('Bengaluru'),
  durationDays: z.number().int().min(1).max(21),
  travelers: z.number().int().min(1).max(20),
  budgetLimit: z.number().min(1000).max(5000000),
  budgetCurrency: z.string().default('INR'),
  travelStyle: z.enum(['budget', 'balanced', 'comfort']).default('balanced'),
  transportMode: z.enum(['train', 'bus', 'flight']).default('train'),
  expenses: z.object({
    transport: z.number().nonnegative(),
    accommodation: z.number().nonnegative(),
    food: z.number().nonnegative(),
    sightseeing: z.number().nonnegative(),
    miscellaneous: z.number().nonnegative(),
    total: z.number().nonnegative(),
  }),
  itinerary: z.array(z.any()).default([]),
  packingList: z.array(z.any()).default([]),
  researchSummary: z.any().optional(),
  status: z.enum(['draft', 'planned', 'completed']).default('planned'),
  aiGenerated: z.boolean().default(true),
  confirmedByUser: z.boolean().refine((v) => v === true, {
    message: 'User confirmation is required before saving a trip.',
  }),
});

export const updateTripSchema = z.object({
  title: z.string().trim().min(2).max(140).optional(),
  budgetLimit: z.number().min(1000).max(5000000).optional(),
  travelStyle: z.enum(['budget', 'balanced', 'comfort']).optional(),
  transportMode: z.enum(['train', 'bus', 'flight']).optional(),
  expenses: z
    .object({
      transport: z.number().nonnegative(),
      accommodation: z.number().nonnegative(),
      food: z.number().nonnegative(),
      sightseeing: z.number().nonnegative(),
      miscellaneous: z.number().nonnegative(),
      total: z.number().nonnegative(),
    })
    .optional(),
  itinerary: z.array(z.any()).optional(),
  packingList: z.array(z.any()).optional(),
  status: z.enum(['draft', 'planned', 'completed']).optional(),
  confirmedByUser: z.boolean().refine((v) => v === true, {
    message: 'Explicit user confirmation is required to modify a saved trip.',
  }),
});

export async function listDestinations(req: Request, res: Response): Promise<void> {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const region = typeof req.query.region === 'string' ? req.query.region.trim() : '';
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const filter: Record<string, unknown> = {};
    if (category && category !== 'all') {
      filter.category = category.toLowerCase();
    }
    if (region && region !== 'all') {
      filter.region = new RegExp(`^${region.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    }
    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: new RegExp(safeSearch, 'i') },
        { state: new RegExp(safeSearch, 'i') },
        { tagline: new RegExp(safeSearch, 'i') },
      ];
    }

    const destinations = await Destination.find(filter).sort({ popularityScore: -1 }).lean();
    res.json({ success: true, destinations });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Failed to fetch destinations.',
    });
  }
}

export async function getDestinationBySlug(req: Request, res: Response): Promise<void> {
  try {
    const slug = String(req.params.slug || '').toLowerCase();
    const destination = await Destination.findOne({ slug }).lean();
    if (!destination) {
      res.status(404).json({ success: false, error: 'Destination not found.' });
      return;
    }
    res.json({ success: true, destination });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Failed to load destination.',
    });
  }
}

export async function listUserTrips(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const trips = await Trip.find({ userId: new Types.ObjectId(req.user!.id) })
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ success: true, trips });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Failed to load trips.',
    });
  }
}

export async function getTripById(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const tripId = String(req.params.id || '');
    if (!Types.ObjectId.isValid(tripId)) {
      res.status(400).json({ success: false, error: 'Invalid trip identifier.' });
      return;
    }
    const trip = await Trip.findOne({
      _id: new Types.ObjectId(tripId),
      userId: new Types.ObjectId(req.user!.id),
    }).lean();

    if (!trip) {
      res.status(404).json({ success: false, error: 'Trip not found or unauthorized.' });
      return;
    }
    res.json({ success: true, trip });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Failed to load trip.',
    });
  }
}

export async function createTrip(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const body = req.body as z.infer<typeof saveTripSchema>;
    const { confirmedByUser: _confirmed, ...tripData } = body;

    const trip = await Trip.create({
      ...tripData,
      userId: new Types.ObjectId(req.user!.id),
    });

    res.status(201).json({ success: true, trip });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Failed to save trip.',
    });
  }
}

export async function updateTrip(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const tripId = String(req.params.id || '');
    if (!Types.ObjectId.isValid(tripId)) {
      res.status(400).json({ success: false, error: 'Invalid trip identifier.' });
      return;
    }
    const body = req.body as z.infer<typeof updateTripSchema>;
    const { confirmedByUser: _confirmed, ...updates } = body;

    const updated = await Trip.findOneAndUpdate(
      { _id: new Types.ObjectId(tripId), userId: new Types.ObjectId(req.user!.id) },
      { $set: updates },
      { new: true }
    );

    if (!updated) {
      res.status(404).json({ success: false, error: 'Trip not found or unauthorized.' });
      return;
    }

    res.json({ success: true, trip: updated });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Failed to update trip.',
    });
  }
}

export async function deleteTrip(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const tripId = String(req.params.id || '');
    if (!Types.ObjectId.isValid(tripId)) {
      res.status(400).json({ success: false, error: 'Invalid trip identifier.' });
      return;
    }
    const deleted = await Trip.findOneAndDelete({
      _id: new Types.ObjectId(tripId),
      userId: new Types.ObjectId(req.user!.id),
    });
    if (!deleted) {
      res.status(404).json({ success: false, error: 'Trip not found or unauthorized.' });
      return;
    }
    res.json({ success: true, deletedId: tripId });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Failed to delete trip.',
    });
  }
}
