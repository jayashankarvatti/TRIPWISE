export type PageRoute = 'home' | 'planner' | 'explore' | 'trips' | 'trip-details';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  homeCity?: string;
  isDemo?: boolean;
}

export interface DestinationAttraction {
  name: string;
  category: string;
  zone: string;
  estimatedCost: number;
  durationHours: number;
  bestTime: string;
  description: string;
}

export interface DestinationItem {
  _id?: string;
  slug: string;
  name: string;
  state: string;
  region: string;
  category: string;
  tagline: string;
  description: string;
  imageUrl?: string;
  accentTone?: string;
  bestTimeToVisit: string;
  avoidMonths: string;
  climateSeasonNote: string;
  idealDurationDays: { min: number; max: number };
  costPerDay: {
    budget: { accommodationPerNight: number; foodPerDay: number; localTransportPerDay: number; sightseeingPerDay: number };
    standard: { accommodationPerNight: number; foodPerDay: number; localTransportPerDay: number; sightseeingPerDay: number };
    comfort: { accommodationPerNight: number; foodPerDay: number; localTransportPerDay: number; sightseeingPerDay: number };
  };
  attractions: DestinationAttraction[];
  culturalInfo: string;
  localExperiences: string[];
  transportGuidance: string;
  precautions: string[];
  packingTags: string[];
  popularityScore: number;
}

export interface ScoredRecommendation {
  slug: string;
  name: string;
  state: string;
  region: string;
  category: string;
  tagline: string;
  imageUrl?: string;
  bestTimeToVisit: string;
  idealDurationDays: { min: number; max: number };
  estimatedCost: number;
  perPersonCost: number;
  withinBudget: boolean;
  recommendationScore: number;
  scoreBreakdown: {
    budgetFit: number;
    preferenceMatch: number;
    durationFit: number;
    popularity: number;
  };
  suitabilitySummary: string;
}

export interface CostSavingAlternative {
  id: string;
  title: string;
  category: string;
  estimatedSavings: number;
  recalculatedTotal: number;
  fitsBudgetAfterChange: boolean;
  tradeoffNote: string;
}

export interface BudgetBreakdownData {
  transport: number;
  accommodation: number;
  food: number;
  sightseeing: number;
  miscellaneous: number;
  total: number;
  perPersonTotal?: number;
  withinBudget?: boolean;
  overBudgetBy?: number;
  alternatives?: CostSavingAlternative[];
}

export interface ItineraryActivity {
  timeSlot: string;
  title: string;
  zone: string;
  category: string;
  estimatedCost: number;
  notes: string;
}

export interface ItineraryDay {
  day: number;
  theme: string;
  activities: ItineraryActivity[];
  meals: string;
  restNote: string;
  estimatedDayCost: number;
}

export interface PackingItem {
  category: string;
  item: string;
  essential: boolean;
  packed: boolean;
}

export interface TripRecord {
  _id: string;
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
  itinerary: ItineraryDay[];
  packingList: PackingItem[];
  researchSummary?: {
    bestTimeToVisit: string;
    culturalNote: string;
    transportGuidance: string;
    precautions: string[];
  };
  status: 'draft' | 'planned' | 'completed';
  aiGenerated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrchestratedResponsePayload {
  success: boolean;
  conversationId: string;
  intent: string;
  agentsInvolved: string[];
  handledBy: string;
  fallbackUsed: boolean;
  fallbackReason?: string;
  requiresConfirmation: boolean;
  response: {
    message: string;
    destination?: string;
    destinationSlug?: string;
    duration?: number;
    travelers?: number;
    originCity?: string;
    estimatedBudget?: number;
    budgetLimit?: number;
    budgetCurrency: string;
    budgetBreakdown?: BudgetBreakdownData;
    recommendations?: ScoredRecommendation[];
    itinerary?: ItineraryDay[];
    research?: {
      destinationName: string;
      bestTimeToVisit: string;
      avoidMonths: string;
      culturalInfo: string;
      localExperiences: string[];
      transportGuidance: string;
      precautions: string[];
      weather?: {
        sourceType: string;
        summary: string;
        disclaimer: string;
      };
    };
    packingChecklist?: PackingItem[];
    suggestions?: string[];
    proposedTripDraft?: Record<string, unknown>;
    proposedModification?: {
      tripId?: string;
      targetDay: number;
      costDelta: number;
      updatedItinerary: ItineraryDay[];
    };
  };
}

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  agentName: string;
  agentsInvolved?: string[];
  intent?: string;
  fallbackUsed?: boolean;
  fallbackReason?: string;
  requiresConfirmation?: boolean;
  structuredData?: OrchestratedResponsePayload['response'];
  createdAt: string;
}

export interface ConversationSummary {
  _id: string;
  conversationTitle: string;
  updatedAt: string;
}

export interface AgentExecutionLog {
  _id: string;
  intent: string;
  agentName: string;
  inputSummary: string;
  executionStatus: 'success' | 'fallback' | 'error' | 'timeout';
  executionDuration: number;
  outputSummary: string;
  errorMessage?: string;
  createdAt: string;
}
