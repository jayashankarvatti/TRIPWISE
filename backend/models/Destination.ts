import mongoose, { Document, Schema } from 'mongoose';

export interface IAttraction {
  name: string;
  category: 'nature' | 'heritage' | 'adventure' | 'culture' | 'food' | 'shopping' | 'relaxation';
  zone: string;
  estimatedCost: number;
  durationHours: number;
  bestTime: string;
  description: string;
}

export interface ICostTier {
  accommodationPerNight: number;
  foodPerDay: number;
  localTransportPerDay: number;
  sightseeingPerDay: number;
}

export interface IHubTransport {
  origin: string;
  trainCostRoundTrip: number;
  busCostRoundTrip: number;
  flightCostRoundTrip: number;
  durationHoursTrain: number;
  durationHoursBus: number;
  durationHoursFlight: number;
}

export interface IDestination extends Document {
  slug: string;
  name: string;
  state: string;
  region: 'North' | 'South' | 'West' | 'East';
  category: 'coastal' | 'mountain' | 'heritage' | 'backwaters' | 'spiritual';
  tagline: string;
  description: string;
  imageUrl?: string;
  accentTone: string;
  bestTimeToVisit: string;
  avoidMonths: string;
  climateSeasonNote: string;
  idealDurationDays: { min: number; max: number };
  costPerDay: {
    budget: ICostTier;
    standard: ICostTier;
    comfort: ICostTier;
  };
  baseTransportFromHubs: IHubTransport[];
  attractions: IAttraction[];
  culturalInfo: string;
  localExperiences: string[];
  transportGuidance: string;
  precautions: string[];
  packingTags: string[];
  popularityScore: number;
}

const AttractionSchema = new Schema<IAttraction>(
  {
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ['nature', 'heritage', 'adventure', 'culture', 'food', 'shopping', 'relaxation'],
      required: true,
    },
    zone: { type: String, required: true },
    estimatedCost: { type: Number, required: true, min: 0 },
    durationHours: { type: Number, required: true, min: 0.5 },
    bestTime: { type: String, required: true },
    description: { type: String, required: true },
  },
  { _id: false }
);

const CostTierSchema = new Schema<ICostTier>(
  {
    accommodationPerNight: { type: Number, required: true },
    foodPerDay: { type: Number, required: true },
    localTransportPerDay: { type: Number, required: true },
    sightseeingPerDay: { type: Number, required: true },
  },
  { _id: false }
);

const HubTransportSchema = new Schema<IHubTransport>(
  {
    origin: { type: String, required: true },
    trainCostRoundTrip: { type: Number, required: true },
    busCostRoundTrip: { type: Number, required: true },
    flightCostRoundTrip: { type: Number, required: true },
    durationHoursTrain: { type: Number, required: true },
    durationHoursBus: { type: Number, required: true },
    durationHoursFlight: { type: Number, required: true },
  },
  { _id: false }
);

const DestinationSchema = new Schema<IDestination>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, index: true },
    state: { type: String, required: true },
    region: { type: String, enum: ['North', 'South', 'West', 'East'], required: true, index: true },
    category: {
      type: String,
      enum: ['coastal', 'mountain', 'heritage', 'backwaters', 'spiritual'],
      required: true,
      index: true,
    },
    tagline: { type: String, required: true },
    description: { type: String, required: true },
    imageUrl: { type: String },
    accentTone: { type: String, default: '#0369A1' },
    bestTimeToVisit: { type: String, required: true },
    avoidMonths: { type: String, required: true },
    climateSeasonNote: { type: String, required: true },
    idealDurationDays: {
      min: { type: Number, required: true },
      max: { type: Number, required: true },
    },
    costPerDay: {
      budget: { type: CostTierSchema, required: true },
      standard: { type: CostTierSchema, required: true },
      comfort: { type: CostTierSchema, required: true },
    },
    baseTransportFromHubs: { type: [HubTransportSchema], default: [] },
    attractions: { type: [AttractionSchema], default: [] },
    culturalInfo: { type: String, required: true },
    localExperiences: { type: [String], default: [] },
    transportGuidance: { type: String, required: true },
    precautions: { type: [String], default: [] },
    packingTags: { type: [String], default: [] },
    popularityScore: { type: Number, default: 85 },
  },
  { timestamps: true }
);

DestinationSchema.index({ name: 'text', state: 'text', tagline: 'text', description: 'text' });

export const Destination =
  mongoose.models.Destination || mongoose.model<IDestination>('Destination', DestinationSchema);
