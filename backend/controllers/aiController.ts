import { Request, Response } from 'express';
import { z } from 'zod';
import { runBudgetOptimizationAgent } from '../ai/agents/budgetOptimizationAgent.js';
import { runDestinationRecommendationAgent } from '../ai/agents/destinationRecommendationAgent.js';
import { runItineraryPlanningAgent } from '../ai/agents/itineraryPlanningAgent.js';
import { runTravelResearchAgent } from '../ai/agents/travelResearchAgent.js';
import { runTravelSupportAgent } from '../ai/agents/travelSupportAgent.js';
import { orchestrateChatRequest } from '../ai/orchestrator/aiOrchestrator.js';
import { getProviderStatus } from '../ai/providers/providerFactory.js';
import { getUserTripById } from '../ai/tools/tripManagementTool.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import {
  deleteUserConversation,
  getConversationWithMessages,
  listUserConversations,
  recordAgentExecutions,
  getUserAgentExecutions,
} from '../services/conversationService.js';

export const chatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  conversationId: z.string().nullable().optional(),
  contextOverrides: z
    .object({
      destination: z.string().optional(),
      originCity: z.string().optional(),
      durationDays: z.number().int().min(1).max(21).optional(),
      travelers: z.number().int().min(1).max(20).optional(),
      budgetLimit: z.number().min(500).max(5000000).optional(),
      travelStyle: z.enum(['budget', 'balanced', 'comfort']).optional(),
      transportMode: z.enum(['train', 'bus', 'flight']).optional(),
      tripId: z.string().optional(),
      pageContext: z.string().optional(),
    })
    .optional(),
});

export const planTripSchema = z.object({
  destination: z.string().trim().optional(),
  originCity: z.string().trim().default('Bengaluru'),
  durationDays: z.number().int().min(1).max(21).default(4),
  travelers: z.number().int().min(1).max(20).default(2),
  budgetLimit: z.number().min(1000).max(5000000).default(20000),
  travelStyle: z.enum(['budget', 'balanced', 'comfort']).default('balanced'),
  transportMode: z.enum(['train', 'bus', 'flight']).default('train'),
  preferences: z.string().trim().optional(),
});

export const recommendSchema = z.object({
  query: z.string().trim().default('Suggest destinations'),
  budgetLimit: z.number().min(1000).max(5000000).default(15000),
  durationDays: z.number().int().min(1).max(21).default(3),
  travelers: z.number().int().min(1).max(20).default(2),
  originCity: z.string().trim().default('Bengaluru'),
  category: z.string().trim().optional(),
  preferences: z.array(z.string()).optional(),
});

export const optimizeBudgetSchema = z.object({
  destination: z.string().trim().min(1),
  durationDays: z.number().int().min(1).max(21).default(4),
  travelers: z.number().int().min(1).max(20).default(2),
  originCity: z.string().trim().default('Bengaluru'),
  travelStyle: z.enum(['budget', 'balanced', 'comfort']).default('balanced'),
  transportMode: z.enum(['train', 'bus', 'flight']).default('flight'),
  budgetLimit: z.number().min(1000).max(5000000).default(15000),
  query: z.string().trim().optional(),
});

export const generateItinerarySchema = z.object({
  destination: z.string().trim().min(1),
  durationDays: z.number().int().min(1).max(14).default(3),
  travelers: z.number().int().min(1).max(20).default(2),
  preferences: z.array(z.string()).optional(),
  budgetTier: z.enum(['budget', 'balanced', 'comfort']).default('balanced'),
  tripId: z.string().optional(),
  targetDay: z.number().int().min(1).max(14).optional(),
  modificationRequest: z.string().trim().optional(),
});

export const researchSchema = z.object({
  destination: z.string().trim().min(1),
  query: z.string().trim().optional(),
});

export const packingSchema = z.object({
  destination: z.string().trim().min(1),
  durationDays: z.number().int().min(1).max(21).default(5),
  query: z.string().trim().optional(),
});

export async function handleChat(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const body = req.body as z.infer<typeof chatSchema>;
    const result = await orchestrateChatRequest({
      userId: req.user?.id,
      message: body.message,
      conversationId: body.conversationId ?? null,
      contextOverrides: body.contextOverrides,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'AI Orchestrator error.',
    });
  }
}

export async function handlePlanTrip(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const body = req.body as z.infer<typeof planTripSchema>;
    const syntheticPrompt = `Plan a ${body.durationDays}-day ${body.destination ? `${body.destination} ` : ''}trip from ${body.originCity} for ${body.travelers} traveler${body.travelers > 1 ? 's' : ''} under ₹${body.budgetLimit}${body.preferences ? ` focused on ${body.preferences}` : ''}.`;

    const result = await orchestrateChatRequest({
      userId: req.user?.id,
      message: syntheticPrompt,
      contextOverrides: {
        destination: body.destination,
        originCity: body.originCity,
        durationDays: body.durationDays,
        travelers: body.travelers,
        budgetLimit: body.budgetLimit,
        travelStyle: body.travelStyle,
        transportMode: body.transportMode,
      },
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Failed to plan trip.',
    });
  }
}

export async function handleRecommendDestinations(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const body = req.body as z.infer<typeof recommendSchema>;
    const agentRes = await runDestinationRecommendationAgent({
      userQuery: body.query,
      budgetLimit: body.budgetLimit,
      durationDays: body.durationDays,
      travelers: body.travelers,
      originCity: body.originCity,
      category: body.category,
      preferences: body.preferences,
      limit: 5,
    });

    await recordAgentExecutions([
      {
        userId: req.user?.id,
        intent: 'DESTINATION_DISCOVERY',
        agentName: agentRes.agentName,
        inputSummary: `Budget ₹${body.budgetLimit}, ${body.durationDays}d, ${body.travelers} travelers`,
        executionStatus: agentRes.fallbackUsed ? 'fallback' : 'success',
        executionDuration: agentRes.executionDuration,
        outputSummary: agentRes.summary,
        errorMessage: agentRes.fallbackReason,
      },
    ]);

    res.json({
      success: true,
      intent: 'DESTINATION_DISCOVERY',
      handledBy: agentRes.agentName,
      agentsInvolved: [agentRes.agentName],
      fallbackUsed: agentRes.fallbackUsed,
      fallbackReason: agentRes.fallbackReason,
      requiresConfirmation: false,
      response: {
        message: agentRes.data.explanation,
        recommendations: agentRes.data.recommendations,
        budgetCurrency: 'INR',
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Destination recommendation failed.',
    });
  }
}

export async function handleOptimizeBudget(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const body = req.body as z.infer<typeof optimizeBudgetSchema>;
    const agentRes = await runBudgetOptimizationAgent({
      userQuery:
        body.query ||
        `Analyze and optimize ${body.durationDays}-day ${body.destination} trip under ₹${body.budgetLimit}`,
      destinationNameOrSlug: body.destination,
      durationDays: body.durationDays,
      travelers: body.travelers,
      originCity: body.originCity,
      travelStyle: body.travelStyle,
      transportMode: body.transportMode,
      budgetLimit: body.budgetLimit,
    });

    await recordAgentExecutions([
      {
        userId: req.user?.id,
        intent: 'BUDGET_OPTIMIZATION',
        agentName: agentRes.agentName,
        inputSummary: `${body.destination}, ₹${body.budgetLimit}, ${body.durationDays}d`,
        executionStatus: agentRes.fallbackUsed ? 'fallback' : 'success',
        executionDuration: agentRes.executionDuration,
        outputSummary: agentRes.summary,
        errorMessage: agentRes.fallbackReason,
      },
    ]);

    res.json({
      success: true,
      intent: 'BUDGET_OPTIMIZATION',
      handledBy: agentRes.agentName,
      agentsInvolved: [agentRes.agentName],
      fallbackUsed: agentRes.fallbackUsed,
      fallbackReason: agentRes.fallbackReason,
      requiresConfirmation: true,
      response: {
        message: agentRes.data.explanation,
        calculation: agentRes.data.calculation,
        budgetCurrency: 'INR',
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Budget optimization failed.',
    });
  }
}

export async function handleGenerateItinerary(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const body = req.body as z.infer<typeof generateItinerarySchema>;
    let existingItinerary;
    if (body.tripId && req.user?.id) {
      const trip = await getUserTripById(req.user.id, body.tripId);
      existingItinerary = trip?.itinerary;
    }

    const agentRes = await runItineraryPlanningAgent({
      destinationNameOrSlug: body.destination,
      durationDays: body.durationDays,
      travelers: body.travelers,
      preferences: body.preferences,
      budgetTier: body.budgetTier,
      existingItinerary,
      targetDay: body.targetDay,
      modificationRequest: body.modificationRequest,
    });

    await recordAgentExecutions([
      {
        userId: req.user?.id,
        intent: agentRes.data.isModification ? 'ITINERARY_MODIFICATION' : 'ITINERARY_GENERATION',
        agentName: agentRes.agentName,
        inputSummary: `${body.destination}, ${body.durationDays}d`,
        executionStatus: agentRes.fallbackUsed ? 'fallback' : 'success',
        executionDuration: agentRes.executionDuration,
        outputSummary: agentRes.summary,
        errorMessage: agentRes.fallbackReason,
      },
    ]);

    res.json({
      success: true,
      intent: agentRes.data.isModification ? 'ITINERARY_MODIFICATION' : 'ITINERARY_GENERATION',
      handledBy: agentRes.agentName,
      agentsInvolved: [agentRes.agentName],
      fallbackUsed: agentRes.fallbackUsed,
      fallbackReason: agentRes.fallbackReason,
      requiresConfirmation: true,
      response: {
        message: agentRes.data.explanation,
        destination: agentRes.data.destinationName,
        destinationSlug: agentRes.data.destinationSlug,
        duration: agentRes.data.durationDays,
        itinerary: agentRes.data.itinerary,
        totalSightseeingCost: agentRes.data.totalSightseeingCost,
        costDelta: agentRes.data.costDelta,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Itinerary generation failed.',
    });
  }
}

export async function handleResearchDestination(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const body = req.body as z.infer<typeof researchSchema>;
    const agentRes = await runTravelResearchAgent({
      userQuery: body.query || `Tell me about ${body.destination}`,
      destinationNameOrSlug: body.destination,
    });

    await recordAgentExecutions([
      {
        userId: req.user?.id,
        intent: 'DESTINATION_RESEARCH',
        agentName: agentRes.agentName,
        inputSummary: `Research ${body.destination}`,
        executionStatus: agentRes.fallbackUsed ? 'fallback' : 'success',
        executionDuration: agentRes.executionDuration,
        outputSummary: agentRes.summary,
        errorMessage: agentRes.fallbackReason,
      },
    ]);

    res.json({
      success: true,
      intent: 'DESTINATION_RESEARCH',
      handledBy: agentRes.agentName,
      agentsInvolved: [agentRes.agentName],
      fallbackUsed: agentRes.fallbackUsed,
      fallbackReason: agentRes.fallbackReason,
      requiresConfirmation: false,
      response: {
        message: agentRes.data.explanation,
        research: agentRes.data,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Destination research failed.',
    });
  }
}

export async function handlePackingList(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const body = req.body as z.infer<typeof packingSchema>;
    const agentRes = await runTravelSupportAgent({
      userQuery: body.query || `What should I pack for ${body.destination} for ${body.durationDays} days?`,
      destinationNameOrSlug: body.destination,
      durationDays: body.durationDays,
    });

    await recordAgentExecutions([
      {
        userId: req.user?.id,
        intent: 'PACKING_AND_SUPPORT',
        agentName: agentRes.agentName,
        inputSummary: `Packing list ${body.destination}, ${body.durationDays}d`,
        executionStatus: agentRes.fallbackUsed ? 'fallback' : 'success',
        executionDuration: agentRes.executionDuration,
        outputSummary: agentRes.summary,
        errorMessage: agentRes.fallbackReason,
      },
    ]);

    res.json({
      success: true,
      intent: 'PACKING_AND_SUPPORT',
      handledBy: agentRes.agentName,
      agentsInvolved: [agentRes.agentName],
      fallbackUsed: agentRes.fallbackUsed,
      fallbackReason: agentRes.fallbackReason,
      requiresConfirmation: false,
      response: {
        message: agentRes.data.explanation,
        destination: agentRes.data.destinationName,
        duration: agentRes.data.durationDays,
        packingChecklist: agentRes.data.packingChecklist,
        preDepartureTips: agentRes.data.preDepartureTips,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Packing checklist generation failed.',
    });
  }
}

export async function handleListConversations(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const conversations = await listUserConversations(req.user!.id);
  res.json({ success: true, conversations });
}

export async function handleGetConversation(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const data = await getConversationWithMessages(req.user!.id, String(req.params.id || ''));
  if (!data) {
    res.status(404).json({ success: false, error: 'Conversation not found or unauthorized.' });
    return;
  }
  res.json({ success: true, ...data });
}

export async function handleDeleteConversation(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const deleted = await deleteUserConversation(req.user!.id, String(req.params.id || ''));
  if (!deleted) {
    res.status(404).json({ success: false, error: 'Conversation not found or unauthorized.' });
    return;
  }
  res.json({ success: true, deletedId: req.params.id });
}

export async function handleListExecutions(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const convId = typeof req.query.conversationId === 'string' ? req.query.conversationId : undefined;
  const executions = await getUserAgentExecutions(req.user!.id, convId);
  res.json({ success: true, executions });
}

export function handleGetProviderStatus(_req: Request, res: Response): void {
  res.json({ success: true, ...getProviderStatus() });
}
