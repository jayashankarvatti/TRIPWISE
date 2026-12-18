import { IDestination } from '../../models/Destination.js';

export type TravelStyle = 'budget' | 'balanced' | 'comfort';
export type TransportMode = 'train' | 'bus' | 'flight';

export interface BudgetCalculationInput {
  destination: IDestination;
  durationDays: number;
  travelers: number;
  originCity?: string;
  travelStyle?: TravelStyle;
  transportMode?: TransportMode;
  budgetLimit?: number;
}

export interface CostSavingAlternative {
  id: string;
  title: string;
  category: 'transport' | 'accommodation' | 'food' | 'sightseeing' | 'duration';
  estimatedSavings: number;
  recalculatedTotal: number;
  fitsBudgetAfterChange: boolean;
  tradeoffNote: string;
}

export interface BudgetCalculationResult {
  destinationName: string;
  destinationSlug: string;
  originCity: string;
  durationDays: number;
  travelers: number;
  travelStyle: TravelStyle;
  transportMode: TransportMode;
  budgetLimit: number;
  expenses: {
    transport: number;
    accommodation: number;
    food: number;
    sightseeing: number;
    miscellaneous: number;
    total: number;
  };
  perPersonTotal: number;
  dailyAverage: number;
  withinBudget: boolean;
  overBudgetBy: number;
  highestCostDriver: string;
  alternatives: CostSavingAlternative[];
}

export function calculateDeterministicBudget(input: BudgetCalculationInput): BudgetCalculationResult {
  const durationDays = Math.max(1, Math.min(21, Math.round(input.durationDays || 3)));
  const travelers = Math.max(1, Math.min(20, Math.round(input.travelers || 1)));
  const style: TravelStyle = input.travelStyle || 'balanced';
  const mode: TransportMode = input.transportMode || 'train';
  const originCity = (input.originCity || 'Bengaluru').trim();
  const tierKey = style === 'balanced' ? 'standard' : style;

  const tier = input.destination.costPerDay[tierKey];
  const nights = Math.max(1, durationDays - 1);
  const roomsNeeded = Math.ceil(travelers / 2);

  // Lookup hub transport cost
  const hubMatch =
    input.destination.baseTransportFromHubs.find(
      (h) => h.origin.toLowerCase() === originCity.toLowerCase()
    ) || input.destination.baseTransportFromHubs[0];

  const perPersonIntercity = hubMatch
    ? mode === 'flight'
      ? hubMatch.flightCostRoundTrip
      : mode === 'bus'
        ? hubMatch.busCostRoundTrip
        : hubMatch.trainCostRoundTrip
    : mode === 'flight'
      ? 7200
      : mode === 'bus'
        ? 2200
        : 1500;

  const intercityTransport = perPersonIntercity * travelers;
  const localTransport = tier.localTransportPerDay * durationDays * Math.ceil(travelers / 2);
  const transport = Math.round(intercityTransport + localTransport);

  const accommodation = Math.round(tier.accommodationPerNight * nights * roomsNeeded);
  const food = Math.round(tier.foodPerDay * durationDays * travelers);
  const sightseeing = Math.round(tier.sightseeingPerDay * durationDays * travelers);
  const subtotal = transport + accommodation + food + sightseeing;
  const miscellaneous = Math.round(subtotal * 0.06);
  const total = subtotal + miscellaneous;

  const budgetLimit = input.budgetLimit && input.budgetLimit > 0 ? input.budgetLimit : total;
  const overBudgetBy = Math.max(0, total - budgetLimit);

  const drivers = [
    { name: 'Transport', value: transport },
    { name: 'Accommodation', value: accommodation },
    { name: 'Food & Dining', value: food },
    { name: 'Sightseeing & Activities', value: sightseeing },
  ].sort((a, b) => b.value - a.value);

  const alternatives: CostSavingAlternative[] = [];

  // Alternative 1: Switch flight to train if currently flight
  if (mode === 'flight' && hubMatch) {
    const trainTotalTransport = hubMatch.trainCostRoundTrip * travelers + localTransport;
    const savings = Math.max(0, transport - trainTotalTransport);
    if (savings > 0) {
      const nextTotal = total - savings;
      alternatives.push({
        id: 'switch-to-train',
        title: `Switch from flight to overnight train from ${hubMatch.origin}`,
        category: 'transport',
        estimatedSavings: savings,
        recalculatedTotal: nextTotal,
        fitsBudgetAfterChange: nextTotal <= budgetLimit,
        tradeoffNote: `Saves ₹${savings.toLocaleString('en-IN')}; increases transit to ~${hubMatch.durationHoursTrain}h each way.`,
      });
    }
  }

  // Alternative 2: Shift accommodation tier down
  if (style !== 'budget') {
    const lowerTier = style === 'comfort' ? input.destination.costPerDay.standard : input.destination.costPerDay.budget;
    const lowerAccom = lowerTier.accommodationPerNight * nights * roomsNeeded;
    const savings = Math.max(0, accommodation - lowerAccom);
    if (savings > 0) {
      const nextTotal = total - savings;
      alternatives.push({
        id: 'downgrade-stay-tier',
        title: style === 'comfort' ? 'Move from luxury resort to boutique standard stay' : 'Switch to verified budget homestay / hostel',
        category: 'accommodation',
        estimatedSavings: savings,
        recalculatedTotal: nextTotal,
        fitsBudgetAfterChange: nextTotal <= budgetLimit,
        tradeoffNote: `Cuts stay spend to ₹${lowerTier.accommodationPerNight.toLocaleString('en-IN')}/night per room.`,
      });
    }
  }

  // Alternative 3: Local eats & curated free attractions
  const foodSavings = Math.round(food * 0.25);
  const sightSavings = Math.round(sightseeing * 0.3);
  const diningSightSavings = foodSavings + sightSavings;
  if (diningSightSavings > 0) {
    const nextTotal = total - diningSightSavings;
    alternatives.push({
      id: 'local-eats-and-free-sights',
      title: 'Eat at local dhabas/cafés and prioritize free scenic viewpoints',
      category: 'food',
      estimatedSavings: diningSightSavings,
      recalculatedTotal: nextTotal,
      fitsBudgetAfterChange: nextTotal <= budgetLimit,
      tradeoffNote: 'Preserves full trip length while trimming dining & paid tour markups.',
    });
  }

  // Alternative 4: Trim 1 day if trip >= 3 days
  if (durationDays >= 3) {
    const oneNight = tier.accommodationPerNight * roomsNeeded;
    const oneDayVar = (tier.foodPerDay + tier.sightseeingPerDay) * travelers + tier.localTransportPerDay * Math.ceil(travelers / 2);
    const daySavings = Math.round(oneNight + oneDayVar);
    const nextTotal = Math.max(intercityTransport, total - daySavings);
    alternatives.push({
      id: 'trim-one-day',
      title: `Shorten itinerary from ${durationDays} days to ${durationDays - 1} days`,
      category: 'duration',
      estimatedSavings: daySavings,
      recalculatedTotal: nextTotal,
      fitsBudgetAfterChange: nextTotal <= budgetLimit,
      tradeoffNote: 'Focuses on top-priority attractions with 1 fewer hotel night.',
    });
  }

  return {
    destinationName: input.destination.name,
    destinationSlug: input.destination.slug,
    originCity: hubMatch ? hubMatch.origin : originCity,
    durationDays,
    travelers,
    travelStyle: style,
    transportMode: mode,
    budgetLimit,
    expenses: {
      transport,
      accommodation,
      food,
      sightseeing,
      miscellaneous,
      total,
    },
    perPersonTotal: Math.round(total / travelers),
    dailyAverage: Math.round(total / durationDays),
    withinBudget: total <= budgetLimit,
    overBudgetBy,
    highestCostDriver: drivers[0]?.name || 'Accommodation',
    alternatives,
  };
}
