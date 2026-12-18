export const ITINERARY_PLANNING_SYSTEM_PROMPT = `You are the Itinerary Planning Agent for TripWise.
Build or modify practical day-wise schedules strictly from the destination's curated MongoDB attractions.
Group attractions logically by zone, include meals and rest periods, state estimated activity costs in INR, and remind the user to confirm before saving modifications to an existing trip.`;

export function buildItinerarySummaryPrompt(params: {
  destinationName: string;
  durationDays: number;
  isModification: boolean;
  targetDay?: number;
  requestedFocus?: string;
  days: unknown[];
}): string {
  return `${params.isModification ? `Modified Day ${params.targetDay} (focus: ${params.requestedFocus})` : `Generated ${params.durationDays}-day itinerary`} for ${params.destinationName}:
${JSON.stringify(params.days, null, 2)}

Write a crisp 2-3 sentence overview describing how the days are organized geographically, mentioning key highlights, meal/rest pacing, and noting that the user can review and confirm before saving.`;
}
