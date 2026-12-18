import { IItineraryDay } from '../../models/Trip.js';
import {
  buildItinerarySummaryPrompt,
  ITINERARY_PLANNING_SYSTEM_PROMPT,
} from '../prompts/itineraryPrompt.js';
import { generateTextWithProvider } from '../providers/providerFactory.js';
import { findDestinationByNameOrSlug } from '../tools/destinationSearchTool.js';
import {
  buildDeterministicItinerary,
  modifyItineraryDayFromDestination,
} from '../tools/itineraryTool.js';
import { AgentResult } from './travelAssistantAgent.js';

export const ITINERARY_AGENT_NAME = 'Itinerary Planning Agent';

export interface ItineraryPlanningOutput {
  destinationName: string;
  destinationSlug: string;
  durationDays: number;
  itinerary: IItineraryDay[];
  totalSightseeingCost: number;
  isModification: boolean;
  targetDay?: number;
  costDelta?: number;
  explanation: string;
}

export async function runItineraryPlanningAgent(params: {
  destinationNameOrSlug: string;
  durationDays?: number;
  travelers?: number;
  preferences?: string[];
  budgetTier?: 'budget' | 'balanced' | 'comfort';
  existingItinerary?: IItineraryDay[];
  targetDay?: number;
  modificationRequest?: string;
}): Promise<AgentResult<ItineraryPlanningOutput>> {
  const startedAt = Date.now();
  const destination =
    (await findDestinationByNameOrSlug(params.destinationNameOrSlug)) ||
    (await findDestinationByNameOrSlug('ooty'));

  if (!destination) {
    throw new Error('Destination not found for itinerary planning.');
  }

  const travelers = params.travelers || 2;
  const isModification = Boolean(
    params.modificationRequest && params.existingItinerary && params.existingItinerary.length > 0
  );

  let itinerary: IItineraryDay[] = [];
  let totalSightseeingCost = 0;
  let costDelta = 0;
  let durationDays = params.durationDays || 3;

  if (isModification && params.existingItinerary) {
    const targetDay = Math.max(1, Math.min(params.existingItinerary.length, params.targetDay || 2));
    const mod = modifyItineraryDayFromDestination({
      destination,
      existingItinerary: params.existingItinerary,
      targetDay,
      requestedFocus: params.modificationRequest || 'adventure',
      travelers,
    });
    itinerary = mod.updatedItinerary;
    costDelta = mod.costDelta;
    durationDays = itinerary.length;
    totalSightseeingCost = itinerary.reduce((sum, d) => sum + d.estimatedDayCost, 0);
  } else {
    const built = buildDeterministicItinerary({
      destination,
      durationDays,
      travelers,
      preferences: params.preferences,
      budgetTier: params.budgetTier,
    });
    itinerary = built.days;
    totalSightseeingCost = built.totalSightseeingCost;
  }

  const deterministicExplanation = isModification
    ? `Prepared an updated Day ${params.targetDay || 2} schedule for ${destination.name} tailored to "${params.modificationRequest}" (activity cost change: ${costDelta >= 0 ? '+' : ''}₹${costDelta.toLocaleString('en-IN')}). Please confirm before saving changes.`
    : `Built a ${durationDays}-day zone-grouped itinerary for ${destination.name} featuring ${itinerary.reduce((s, d) => s + d.activities.length, 0)} curated stops, meal breaks, and rest windows (est. activity spend ₹${totalSightseeingCost.toLocaleString('en-IN')}).`;

  try {
    const aiRes = await generateTextWithProvider({
      systemInstruction: ITINERARY_PLANNING_SYSTEM_PROMPT,
      prompt: buildItinerarySummaryPrompt({
        destinationName: destination.name,
        durationDays,
        isModification,
        targetDay: params.targetDay,
        requestedFocus: params.modificationRequest,
        days: itinerary,
      }),
      timeoutMs: 14000,
    });

    return {
      agentName: ITINERARY_AGENT_NAME,
      data: {
        destinationName: destination.name,
        destinationSlug: destination.slug,
        durationDays,
        itinerary,
        totalSightseeingCost,
        isModification,
        targetDay: params.targetDay,
        costDelta,
        explanation: aiRes.text,
      },
      summary: `${isModification ? `Modified Day ${params.targetDay || 2}` : `Generated ${durationDays}-day itinerary`} for ${destination.name}.`,
      fallbackUsed: false,
      executionDuration: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      agentName: ITINERARY_AGENT_NAME,
      data: {
        destinationName: destination.name,
        destinationSlug: destination.slug,
        durationDays,
        itinerary,
        totalSightseeingCost,
        isModification,
        targetDay: params.targetDay,
        costDelta,
        explanation: deterministicExplanation,
      },
      summary: `Generated curated ${durationDays}-day schedule from MongoDB attractions.`,
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : 'AI provider unavailable',
      executionDuration: Date.now() - startedAt,
    };
  }
}
