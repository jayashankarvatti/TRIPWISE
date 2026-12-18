import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IItineraryActivity {
  timeSlot: string;
  title: string;
  zone: string;
  category: string;
  estimatedCost: number;
  notes: string;
}

export interface IItineraryDay {
  day: number;
  theme: string;
  activities: IItineraryActivity[];
  meals: string;
  restNote: string;
  estimatedDayCost: number;
}

export interface IPackingItem {
  category: string;
  item: string;
  essential: boolean;
  packed: boolean;
}

export interface ITrip extends Document {
  userId: Types.ObjectId;
  title: string;
  destinationSlug: string;
  destinationName: string;
  originCity: string;
  durationDays: number;
  travelers: number;
  budgetLimit: number;
  budgetCurrency: string;
  travelStyle: 'budget' | 'balanced' | 'comfort';
  transportMode: 'train' | 'bus' | 'flight';
  expenses: {
    transport: number;
    accommodation: number;
    food: number;
    sightseeing: number;
    miscellaneous: number;
    total: number;
  };
  itinerary: IItineraryDay[];
  packingList: IPackingItem[];
  researchSummary?: {
    bestTimeToVisit: string;
    culturalNote: string;
    transportGuidance: string;
    precautions: string[];
  };
  status: 'draft' | 'planned' | 'completed';
  aiGenerated: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ItineraryActivitySchema = new Schema<IItineraryActivity>(
  {
    timeSlot: { type: String, required: true },
    title: { type: String, required: true },
    zone: { type: String, required: true },
    category: { type: String, required: true },
    estimatedCost: { type: Number, required: true, min: 0 },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const ItineraryDaySchema = new Schema<IItineraryDay>(
  {
    day: { type: Number, required: true },
    theme: { type: String, required: true },
    activities: { type: [ItineraryActivitySchema], default: [] },
    meals: { type: String, default: '' },
    restNote: { type: String, default: '' },
    estimatedDayCost: { type: Number, default: 0 },
  },
  { _id: false }
);

const PackingItemSchema = new Schema<IPackingItem>(
  {
    category: { type: String, required: true },
    item: { type: String, required: true },
    essential: { type: Boolean, default: true },
    packed: { type: Boolean, default: false },
  },
  { _id: false }
);

const TripSchema = new Schema<ITrip>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    destinationSlug: { type: String, required: true, index: true },
    destinationName: { type: String, required: true },
    originCity: { type: String, default: 'Bengaluru' },
    durationDays: { type: Number, required: true, min: 1, max: 21 },
    travelers: { type: Number, required: true, min: 1, max: 20 },
    budgetLimit: { type: Number, required: true, min: 1000 },
    budgetCurrency: { type: String, default: 'INR' },
    travelStyle: { type: String, enum: ['budget', 'balanced', 'comfort'], default: 'balanced' },
    transportMode: { type: String, enum: ['train', 'bus', 'flight'], default: 'train' },
    expenses: {
      transport: { type: Number, required: true, min: 0 },
      accommodation: { type: Number, required: true, min: 0 },
      food: { type: Number, required: true, min: 0 },
      sightseeing: { type: Number, required: true, min: 0 },
      miscellaneous: { type: Number, required: true, min: 0 },
      total: { type: Number, required: true, min: 0 },
    },
    itinerary: { type: [ItineraryDaySchema], default: [] },
    packingList: { type: [PackingItemSchema], default: [] },
    researchSummary: {
      bestTimeToVisit: String,
      culturalNote: String,
      transportGuidance: String,
      precautions: [String],
    },
    status: { type: String, enum: ['draft', 'planned', 'completed'], default: 'planned' },
    aiGenerated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

TripSchema.index({ userId: 1, createdAt: -1 });

export const Trip = mongoose.models.Trip || mongoose.model<ITrip>('Trip', TripSchema);
