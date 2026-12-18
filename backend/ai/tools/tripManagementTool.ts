import { Types } from 'mongoose';
import { ITrip, Trip } from '../../models/Trip.js';

export async function getUserTrips(userId: string): Promise<ITrip[]> {
  if (!Types.ObjectId.isValid(userId)) return [];
  return (await Trip.find({ userId: new Types.ObjectId(userId) })
    .sort({ updatedAt: -1 })
    .lean()) as unknown as ITrip[];
}

export async function getUserTripById(userId: string, tripId: string): Promise<ITrip | null> {
  if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(tripId)) {
    return null;
  }
  const trip = await Trip.findOne({
    _id: new Types.ObjectId(tripId),
    userId: new Types.ObjectId(userId),
  }).lean();
  return (trip as unknown as ITrip) ?? null;
}

export async function saveConfirmedTripForUser(
  userId: string,
  payload: Partial<ITrip> & { title: string; destinationSlug: string; destinationName: string }
): Promise<ITrip> {
  const doc = await Trip.create({
    ...payload,
    userId: new Types.ObjectId(userId),
    status: payload.status || 'planned',
    aiGenerated: payload.aiGenerated ?? true,
  });
  return doc;
}

export async function updateConfirmedTripForUser(
  userId: string,
  tripId: string,
  updates: Record<string, unknown>
): Promise<ITrip | null> {
  if (!Types.ObjectId.isValid(userId) || !Types.ObjectId.isValid(tripId)) {
    return null;
  }
  return await Trip.findOneAndUpdate(
    { _id: new Types.ObjectId(tripId), userId: new Types.ObjectId(userId) },
    { $set: updates },
    { new: true }
  );
}
