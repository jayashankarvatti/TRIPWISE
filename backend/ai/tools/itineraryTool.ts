import { IAttraction, IDestination } from '../../models/Destination.js';
import { IItineraryActivity, IItineraryDay } from '../../models/Trip.js';

export interface ItineraryGenerationInput {
  destination: IDestination;
  durationDays: number;
  travelers: number;
  preferences?: string[];
  budgetTier?: 'budget' | 'balanced' | 'comfort';
}

export function buildDeterministicItinerary(input: ItineraryGenerationInput): {
  days: IItineraryDay[];
  totalSightseeingCost: number;
} {
  const daysCount = Math.max(1, Math.min(14, input.durationDays || 3));
  const travelers = Math.max(1, input.travelers || 2);
  const prefs = (input.preferences || []).map((p) => p.toLowerCase());

  // Group attractions by geographic zone so days stay geographically clustered
  const byZone = new Map<string, IAttraction[]>();
  const sortedAttractions = [...input.destination.attractions].sort((a, b) => {
    const aScore = prefs.includes(a.category) ? 1 : 0;
    const bScore = prefs.includes(b.category) ? 1 : 0;
    return bScore - aScore;
  });

  for (const attr of sortedAttractions) {
    const list = byZone.get(attr.zone) ?? [];
    list.push(attr);
    byZone.set(attr.zone, list);
  }

  const zones = Array.from(byZone.entries());
  const days: IItineraryDay[] = [];
  const usedNames = new Set<string>();

  for (let d = 1; d <= daysCount; d += 1) {
    const activities: IItineraryActivity[] = [];

    if (d === 1) {
      activities.push({
        timeSlot: '09:30 AM',
        title: `Arrival in ${input.destination.name} & Check-in`,
        zone: 'Town Center',
        category: 'logistics',
        estimatedCost: 0,
        notes: 'Freshen up, confirm local transit, and enjoy a light welcome meal.',
      });
    }

    const zoneEntry = zones[(d - 1) % Math.max(zones.length, 1)];
    const zoneName = zoneEntry?.[0] || 'Central Zone';
    const candidates = (zoneEntry?.[1] || []).filter((a) => !usedNames.has(a.name));
    const fallbackCandidates = sortedAttractions.filter((a) => !usedNames.has(a.name));

    const slots = d === 1 ? ['02:30 PM', '05:30 PM'] : d === daysCount ? ['09:30 AM', '01:30 PM'] : ['09:00 AM', '02:00 PM', '05:15 PM'];
    const pool = [...candidates, ...fallbackCandidates];

    for (const slot of slots) {
      const pick = pool.find((item) => !usedNames.has(item.name));
      if (!pick) break;
      usedNames.add(pick.name);
      activities.push({
        timeSlot: slot,
        title: pick.name,
        zone: pick.zone,
        category: pick.category,
        estimatedCost: pick.estimatedCost * travelers,
        notes: pick.description,
      });
    }

    if (d === daysCount) {
      activities.push({
        timeSlot: '04:30 PM',
        title: `Local Market Walk & Departure from ${input.destination.name}`,
        zone: 'Town Center',
        category: 'shopping',
        estimatedCost: 0,
        notes: 'Pick up regional crafts/spices before heading to station or airport.',
      });
    }

    const estimatedDayCost = activities.reduce((sum, a) => sum + a.estimatedCost, 0);
    const theme =
      d === 1
        ? `Arrival & ${zoneName} Orientation`
        : d === daysCount
          ? `Morning Highlights & Departure`
          : `${zoneName} Deep Exploration`;

    days.push({
      day: d,
      theme,
      activities,
      meals: `Regional breakfast at stay · Lunch near ${zoneName} · Local dinner specialty`,
      restNote: d === 1 ? 'Keep afternoon light to recover from transit.' : 'Midday cafe/hotel break between 12:30 PM and 2:00 PM.',
      estimatedDayCost,
    });
  }

  const totalSightseeingCost = days.reduce((sum, day) => sum + day.estimatedDayCost, 0);
  return { days, totalSightseeingCost };
}

export function modifyItineraryDayFromDestination(params: {
  destination: IDestination;
  existingItinerary: IItineraryDay[];
  targetDay: number;
  requestedFocus: string;
  travelers: number;
}): {
  updatedItinerary: IItineraryDay[];
  replacedDay: IItineraryDay;
  costDelta: number;
} {
  const travelers = Math.max(1, params.travelers || 2);
  const focusLower = params.requestedFocus.toLowerCase();

  // Map requested focus keywords to attraction categories
  const desiredCategories: string[] = [];
  if (focusLower.includes('adventure') || focusLower.includes('trek') || focusLower.includes('raft') || focusLower.includes('kayak')) {
    desiredCategories.push('adventure', 'nature');
  } else if (focusLower.includes('food') || focusLower.includes('culinary') || focusLower.includes('spice')) {
    desiredCategories.push('food', 'culture');
  } else if (focusLower.includes('relax') || focusLower.includes('chill') || focusLower.includes('beach')) {
    desiredCategories.push('relaxation', 'nature');
  } else if (focusLower.includes('culture') || focusLower.includes('heritage') || focusLower.includes('temple')) {
    desiredCategories.push('heritage', 'culture');
  } else {
    desiredCategories.push('adventure', 'nature', 'culture');
  }

  const matchingAttractions = params.destination.attractions.filter((a) =>
    desiredCategories.includes(a.category)
  );
  const pool =
    matchingAttractions.length >= 2
      ? matchingAttractions
      : params.destination.attractions;

  const targetIndex = Math.max(
    0,
    Math.min(params.existingItinerary.length - 1, params.targetDay - 1)
  );
  const previousDay = params.existingItinerary[targetIndex];
  const slots = ['08:30 AM', '01:30 PM', '05:00 PM'];

  const newActivities: IItineraryActivity[] = pool.slice(0, 3).map((attr, idx) => ({
    timeSlot: slots[idx] || '03:00 PM',
    title: attr.name,
    zone: attr.zone,
    category: attr.category,
    estimatedCost: attr.estimatedCost * travelers,
    notes: attr.description,
  }));

  const newDayCost = newActivities.reduce((sum, a) => sum + a.estimatedCost, 0);
  const oldDayCost = previousDay?.estimatedDayCost || 0;

  const replacedDay: IItineraryDay = {
    day: params.targetDay,
    theme: `Day ${params.targetDay}: ${capitalize(desiredCategories[0] || 'Custom')} Focus`,
    activities: newActivities,
    meals: previousDay?.meals || 'Local breakfast, trail lunch, and regional dinner',
    restNote: 'Hydrate well and pace energy between morning and afternoon blocks.',
    estimatedDayCost: newDayCost,
  };

  const updatedItinerary = params.existingItinerary.map((day, idx) =>
    idx === targetIndex ? replacedDay : day
  );

  return {
    updatedItinerary,
    replacedDay,
    costDelta: newDayCost - oldDayCost,
  };
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
