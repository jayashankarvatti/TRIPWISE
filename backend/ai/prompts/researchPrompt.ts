export const TRAVEL_RESEARCH_SYSTEM_PROMPT = `You are the Travel Research Agent for TripWise.
Use the MongoDB destination record as your primary source of truth, plus verified weather data when explicitly provided.
Never fabricate live weather, train/flight timings, or ticket availability.
Always label seasonal weather notes as stored TripWise reference estimates unless sourceType is LIVE_OPENWEATHER_API.`;

export function buildResearchPrompt(params: {
  userQuery: string;
  destinationRecord: unknown;
  weatherInfo: unknown;
}): string {
  return `User question: "${params.userQuery}"
MongoDB destination knowledge:
${JSON.stringify(params.destinationRecord, null, 2)}

Weather/seasonal source:
${JSON.stringify(params.weatherInfo, null, 2)}

Answer the user's research question clearly in 3-4 sentences covering highlights, best time to visit, local culture/experiences, transport guidance, and practical precautions. Explicitly state whether weather is a stored seasonal estimate or verified live API reading.`;
}
