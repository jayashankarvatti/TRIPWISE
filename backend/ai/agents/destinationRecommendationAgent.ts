import {
  buildDestinationRecommendationPrompt,
  DESTINATION_RECOMMENDATION_SYSTEM_PROMPT,
} from '../prompts/destinationPrompt.js';
import { generateTextWithProvider } from '../providers/providerFactory.js';
import {
  ScoredDestinationRecommendation,
  searchAndScoreDestinations,
} from '../tools/destinationSearchTool.js';
import { AgentResult } from './travelAssistantAgent.js';

export const DESTINATION_AGENT_NAME = 'Destination Recommendation Agent';

export interface DestinationRecommendationOutput {
  recommendations: ScoredDestinationRecommendation[];
  explanation: string;
}

export async function runDestinationRecommendationAgent(params: {
  userQuery: string;
  budgetLimit?: number;
  durationDays?: number;
  travelers?: number;
  originCity?: string;
  category?: string;
  preferences?: string[];
  limit?: number;
}): Promise<AgentResult<DestinationRecommendationOutput>> {
  const startedAt = Date.now();
  const budgetLimit = params.budgetLimit && params.budgetLimit > 0 ? params.budgetLimit : 15000;
  const durationDays = params.durationDays || 3;
  const travelers = params.travelers || 2;

  // Step 1: Retrieve & score grounded destinations from MongoDB
  const recommendations = await searchAndScoreDestinations({
    query: params.userQuery,
    category: params.category,
    budgetLimit,
    durationDays,
    travelers,
    originCity: params.originCity,
    preferences: params.preferences,
    limit: params.limit ?? 4,
  });

  const top = recommendations[0];
  const deterministicExplanation = top
    ? `Top match from TripWise's catalog is ${top.name} (${top.state}) with a ${top.recommendationScore}/100 suitability score and an estimated cost of ₹${top.estimatedCost.toLocaleString('en-IN')} for ${travelers} traveler${travelers > 1 ? 's' : ''} (${durationDays} days).`
    : 'No matching destinations were found for the specified criteria.';

  // Step 2: Ask LLM to craft nuanced explanation grounded in MongoDB scores
  try {
    const aiRes = await generateTextWithProvider({
      systemInstruction: DESTINATION_RECOMMENDATION_SYSTEM_PROMPT,
      prompt: buildDestinationRecommendationPrompt({
        userQuery: params.userQuery,
        budgetLimit,
        durationDays,
        travelers,
        scoredCandidates: recommendations,
      }),
      timeoutMs: 14000,
    });

    return {
      agentName: DESTINATION_AGENT_NAME,
      data: { recommendations, explanation: aiRes.text },
      summary: `Ranked ${recommendations.length} MongoDB destinations (top: ${top?.name ?? 'none'}).`,
      fallbackUsed: false,
      executionDuration: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      agentName: DESTINATION_AGENT_NAME,
      data: { recommendations, explanation: deterministicExplanation },
      summary: `Ranked ${recommendations.length} MongoDB destinations via weighted scoring fallback.`,
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : 'AI provider unavailable',
      executionDuration: Date.now() - startedAt,
    };
  }
}
