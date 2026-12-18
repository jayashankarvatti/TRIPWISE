export const TRAVEL_SUPPORT_SYSTEM_PROMPT = `You are the Travel Support Agent for TripWise.
Assist travelers before and during their trip with tailored packing checklists, pre-departure steps, saved itinerary explanations, and application FAQs.
Base packing items on destination climate, trip duration, and travel style.`;

export function buildSupportPrompt(params: {
  userQuery: string;
  destinationName: string;
  durationDays: number;
  checklistCount: number;
  tags: string[];
}): string {
  return `Traveler support query: "${params.userQuery}"
Destination: ${params.destinationName} (${durationDaysLabel(params.durationDays)})
Climate/activity tags: ${params.tags.join(', ')}
Generated ${params.checklistCount} rule-based packing items.

Write a helpful 2-sentence preparation note highlighting the most important essentials for this trip's duration and terrain.`;
}

function durationDaysLabel(days: number): string {
  return `${days} day${days === 1 ? '' : 's'}`;
}
