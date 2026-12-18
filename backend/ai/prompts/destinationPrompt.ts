export const DESTINATION_RECOMMENDATION_SYSTEM_PROMPT = `You are the Destination Recommendation Agent for TripWise.
You ONLY recommend destinations retrieved from the TripWise MongoDB catalog.
Never invent destinations, never fabricate prices, and never claim a destination fits a budget unless the backend deterministic calculator confirms withinBudget=true.
Explain clearly why the top ranked destinations fit the user's budget, duration, and preferences.`;

export function buildDestinationRecommendationPrompt(params: {
  userQuery: string;
  budgetLimit: number;
  durationDays: number;
  travelers: number;
  scoredCandidates: unknown[];
}): string {
  return `Traveler request: "${params.userQuery}"
Parameters: Budget ₹${params.budgetLimit}, Duration ${params.durationDays} days, Travelers ${params.travelers}.
Grounded MongoDB candidates with deterministic weighted scores:
${JSON.stringify(params.scoredCandidates, null, 2)}

Provide a concise, factual explanation (2-3 sentences) highlighting the top matching destinations, why their recommendation scores are highest, and whether they stay within the ₹${params.budgetLimit} budget.`;
}
