import { Destination } from '../../models/Destination.js';
import {
  ExecutionLogInput,
  getOrCreateConversation,
  getRecentMessages,
  recordAgentExecutions,
  saveMessage,
  updateConversationContext,
} from '../../services/conversationService.js';
import {
  BUDGET_AGENT_NAME,
  runBudgetOptimizationAgent,
} from '../agents/budgetOptimizationAgent.js';
import {
  DESTINATION_AGENT_NAME,
  runDestinationRecommendationAgent,
} from '../agents/destinationRecommendationAgent.js';
import {
  ITINERARY_AGENT_NAME,
  runItineraryPlanningAgent,
} from '../agents/itineraryPlanningAgent.js';
import {
  runTravelAssistantExtraction,
  runTravelAssistantSynthesis,
  TRAVEL_ASSISTANT_AGENT_NAME,
} from '../agents/travelAssistantAgent.js';
import {
  RESEARCH_AGENT_NAME,
  runTravelResearchAgent,
} from '../agents/travelResearchAgent.js';
import {
  runTravelSupportAgent,
  SUPPORT_AGENT_NAME,
} from '../agents/travelSupportAgent.js';
import { TransportMode, TravelStyle } from '../tools/budgetCalculatorTool.js';
import { getUserTripById, getUserTrips } from '../tools/tripManagementTool.js';
import {
  TravelIntent,
  ValidatedOrchestratedResponse,
  validateAndSanitizeOrchestratedResponse,
} from '../validators/aiResponseValidator.js';

export interface OrchestratorContextInput {
  destination?: string;
  originCity?: string;
  durationDays?: number;
  travelers?: number;
  budgetLimit?: number;
  travelStyle?: TravelStyle;
  transportMode?: TransportMode;
  tripId?: string;
  pageContext?: string;
}

export interface OrchestrateChatInput {
  userId?: string;
  message: string;
  conversationId?: string | null;
  contextOverrides?: OrchestratorContextInput;
}

function buildSuggestionsForIntent(intent: TravelIntent, destination?: string): string[] {
  const destLabel = destination || 'Goa';
  switch (intent) {
    case 'DESTINATION_DISCOVERY':
      return [
        `Plan a 4-day ${destLabel} trip under ₹18,000`,
        `What is the best time to visit ${destLabel}?`,
        `Create a packing list for ${destLabel}`,
      ];
    case 'BUDGET_OPTIMIZATION':
      return [
        `Generate a 3-day itinerary for ${destLabel}`,
        `Show packing essentials for ${destLabel}`,
        `Compare ${destLabel} with Ooty under ₹15,000`,
      ];
    case 'ITINERARY_GENERATION':
    case 'ITINERARY_MODIFICATION':
      return [
        `Replace Day 2 sightseeing with adventure activities`,
        `Optimize this ${destLabel} trip budget`,
        `Create a packing checklist for ${destLabel}`,
      ];
    case 'DESTINATION_RESEARCH':
      return [
        `Plan a 3-day itinerary for ${destLabel}`,
        `Estimate budget for ${destLabel} for 2 travelers`,
        `What should I pack for ${destLabel}?`,
      ];
    case 'PACKING_AND_SUPPORT':
      return [
        `Check local transport & precautions for ${destLabel}`,
        `Build a 4-day ${destLabel} itinerary`,
      ];
    default:
      return [
        `Plan a 4-day Goa trip under ₹20,000`,
        `Suggest mountain destinations under ₹12,000`,
        `Create a 3-day itinerary for Ooty`,
      ];
  }
}

export async function orchestrateChatRequest(
  input: OrchestrateChatInput
): Promise<ValidatedOrchestratedResponse> {
  const executionLogs: ExecutionLogInput[] = [];
  const agentsInvolved = new Set<string>([TRAVEL_ASSISTANT_AGENT_NAME]);
  let fallbackUsed = false;
  let fallbackReason: string | undefined;

  // Step 1: Retrieve conversation & user context (strictly user-scoped when authenticated)
  let conversationId = input.conversationId || 'ephemeral-session';
  let activeContext: Record<string, unknown> = { ...(input.contextOverrides || {}) };
  let historySummary = '';

  if (input.userId) {
    const conv = await getOrCreateConversation({
      userId: input.userId,
      conversationId: input.conversationId,
      titleSeed: input.message,
    });
    conversationId = conv._id.toString();
    activeContext = {
      ...(conv.activeContext || {}),
      ...(input.contextOverrides || {}),
    };

    const recent = await getRecentMessages(input.userId, conversationId, 6);
    historySummary = recent
      .map((m) => `${m.role === 'user' ? 'User' : m.agentName}: ${m.content}`)
      .join('\n');

    await saveMessage({
      userId: input.userId,
      conversationId,
      role: 'user',
      content: input.message,
      agentName: 'User',
    });
  }

  const destNames = (await Destination.find({}, 'name').lean()).map(
    (d) => (d as unknown as { name: string }).name
  );

  // Step 2: Travel Assistant Agent analyzes intent & slots
  const extractResult = await runTravelAssistantExtraction({
    message: input.message,
    historySummary,
    activeContext,
    availableDestinations: destNames,
  });

  if (extractResult.fallbackUsed) {
    fallbackUsed = true;
    fallbackReason = extractResult.fallbackReason;
  }

  executionLogs.push({
    userId: input.userId,
    conversationId: input.userId ? conversationId : undefined,
    intent: extractResult.data.intent,
    agentName: extractResult.agentName,
    inputSummary: input.message,
    executionStatus: extractResult.fallbackUsed ? 'fallback' : 'success',
    executionDuration: extractResult.executionDuration,
    outputSummary: extractResult.summary,
    errorMessage: extractResult.fallbackReason,
  });

  const slots = extractResult.data;
  const intent = slots.intent;

  // Update persisted conversation context if authenticated
  if (input.userId) {
    await updateConversationContext(input.userId, conversationId, {
      destination: slots.destination,
      originCity: slots.originCity,
      durationDays: slots.durationDays,
      travelers: slots.travelers,
      budgetLimit: slots.budgetLimit,
      travelStyle: slots.travelStyle,
      tripId: input.contextOverrides?.tripId,
    });
  }

  // Case A: Travel Assistant needs clarifying questions before running downstream agents
  if (slots.needsClarification && slots.clarificationQuestion) {
    const responsePayload = validateAndSanitizeOrchestratedResponse({
      success: true,
      conversationId,
      intent,
      agentsInvolved: [TRAVEL_ASSISTANT_AGENT_NAME],
      handledBy: TRAVEL_ASSISTANT_AGENT_NAME,
      fallbackUsed,
      fallbackReason,
      requiresConfirmation: false,
      response: {
        message: slots.clarificationQuestion,
        budgetCurrency: 'INR',
        recommendations: [],
        itinerary: [],
        suggestions: buildSuggestionsForIntent(intent, slots.destination),
      },
    });

    if (input.userId) {
      await saveMessage({
        userId: input.userId,
        conversationId,
        role: 'assistant',
        content: responsePayload.response.message,
        agentName: TRAVEL_ASSISTANT_AGENT_NAME,
        agentsInvolved: responsePayload.agentsInvolved,
        intent,
        structuredData: responsePayload.response as unknown as Record<string, unknown>,
        fallbackUsed,
      });
      await recordAgentExecutions(executionLogs);
    }

    return responsePayload;
  }

  // Prepare normalized parameters
  const durationDays = slots.durationDays || 3;
  const travelers = slots.travelers || 2;
  const originCity = slots.originCity || 'Bengaluru';
  const budgetLimit = slots.budgetLimit || 20000;
  const travelStyle: TravelStyle = slots.travelStyle || 'balanced';
  const transportMode: TransportMode = slots.transportMode || 'train';

  let selectedDestination = slots.destination;
  let recommendations: unknown[] = [];
  let budgetBreakdown: Record<string, unknown> | undefined;
  let itinerary: unknown[] = [];
  let research: Record<string, unknown> | undefined;
  let packingChecklist: unknown[] | undefined;
  let proposedTripDraft: Record<string, unknown> | undefined;
  let proposedModification: Record<string, unknown> | undefined;
  let requiresConfirmation = false;
  let handledBy = TRAVEL_ASSISTANT_AGENT_NAME;
  const factsParts: string[] = [];
  let deterministicMessage = '';

  // Case B: Selective orchestration by intent
  if (intent === 'DESTINATION_DISCOVERY') {
    const destRes = await runDestinationRecommendationAgent({
      userQuery: input.message,
      budgetLimit,
      durationDays,
      travelers,
      originCity,
      category: slots.categoryPreference,
      preferences: slots.categoryPreference ? [slots.categoryPreference] : [],
      limit: 4,
    });
    agentsInvolved.add(DESTINATION_AGENT_NAME);
    handledBy = DESTINATION_AGENT_NAME;
    if (destRes.fallbackUsed) {
      fallbackUsed = true;
      fallbackReason = fallbackReason || destRes.fallbackReason;
    }
    executionLogs.push({
      userId: input.userId,
      conversationId: input.userId ? conversationId : undefined,
      intent,
      agentName: destRes.agentName,
      inputSummary: `Budget ₹${budgetLimit}, ${durationDays}d, ${travelers} travelers`,
      executionStatus: destRes.fallbackUsed ? 'fallback' : 'success',
      executionDuration: destRes.executionDuration,
      outputSummary: destRes.summary,
      errorMessage: destRes.fallbackReason,
    });

    recommendations = destRes.data.recommendations;
    selectedDestination = destRes.data.recommendations[0]?.name || selectedDestination;
    deterministicMessage = destRes.data.explanation;
    factsParts.push(destRes.data.explanation);
  } else if (intent === 'BUDGET_OPTIMIZATION') {
    const targetDest = selectedDestination || 'Goa';
    const budgetRes = await runBudgetOptimizationAgent({
      userQuery: input.message,
      destinationNameOrSlug: targetDest,
      durationDays,
      travelers,
      originCity,
      travelStyle,
      transportMode,
      budgetLimit,
    });
    agentsInvolved.add(BUDGET_AGENT_NAME);
    handledBy = BUDGET_AGENT_NAME;
    if (budgetRes.fallbackUsed) {
      fallbackUsed = true;
      fallbackReason = fallbackReason || budgetRes.fallbackReason;
    }
    executionLogs.push({
      userId: input.userId,
      conversationId: input.userId ? conversationId : undefined,
      intent,
      agentName: budgetRes.agentName,
      inputSummary: `${targetDest}, ₹${budgetLimit}, ${durationDays}d`,
      executionStatus: budgetRes.fallbackUsed ? 'fallback' : 'success',
      executionDuration: budgetRes.executionDuration,
      outputSummary: budgetRes.summary,
      errorMessage: budgetRes.fallbackReason,
    });

    const calc = budgetRes.data.calculation;
    selectedDestination = calc.destinationName;
    budgetBreakdown = {
      ...calc.expenses,
      perPersonTotal: calc.perPersonTotal,
      withinBudget: calc.withinBudget,
      overBudgetBy: calc.overBudgetBy,
      alternatives: calc.alternatives,
    };
    requiresConfirmation = true;
    deterministicMessage = budgetRes.data.explanation;
    factsParts.push(budgetRes.data.explanation);
  } else if (intent === 'ITINERARY_GENERATION') {
    const targetDest = selectedDestination || 'Ooty';
    const itinRes = await runItineraryPlanningAgent({
      destinationNameOrSlug: targetDest,
      durationDays,
      travelers,
      preferences: slots.categoryPreference ? [slots.categoryPreference] : [],
      budgetTier: travelStyle,
    });
    agentsInvolved.add(ITINERARY_AGENT_NAME);
    handledBy = ITINERARY_AGENT_NAME;
    if (itinRes.fallbackUsed) {
      fallbackUsed = true;
      fallbackReason = fallbackReason || itinRes.fallbackReason;
    }
    executionLogs.push({
      userId: input.userId,
      conversationId: input.userId ? conversationId : undefined,
      intent,
      agentName: itinRes.agentName,
      inputSummary: `${targetDest}, ${durationDays}d`,
      executionStatus: itinRes.fallbackUsed ? 'fallback' : 'success',
      executionDuration: itinRes.executionDuration,
      outputSummary: itinRes.summary,
      errorMessage: itinRes.fallbackReason,
    });

    selectedDestination = itinRes.data.destinationName;
    itinerary = itinRes.data.itinerary;
    requiresConfirmation = true;
    deterministicMessage = itinRes.data.explanation;
    factsParts.push(itinRes.data.explanation);
  } else if (intent === 'ITINERARY_MODIFICATION') {
    let existingTrip =
      input.userId && input.contextOverrides?.tripId
        ? await getUserTripById(input.userId, input.contextOverrides.tripId)
        : null;

    if (!existingTrip && input.userId) {
      const userTrips = await getUserTrips(input.userId);
      existingTrip =
        (selectedDestination
          ? userTrips.find((t) =>
              t.destinationName.toLowerCase().includes(selectedDestination!.toLowerCase())
            )
          : userTrips[0]) || null;
    }

    const targetDest = existingTrip?.destinationName || selectedDestination || 'Ooty';
    const baseDuration = existingTrip?.durationDays || durationDays;
    let baseItinerary = existingTrip?.itinerary;

    if (!baseItinerary || baseItinerary.length === 0) {
      const initialItin = await runItineraryPlanningAgent({
        destinationNameOrSlug: targetDest,
        durationDays: baseDuration,
        travelers: existingTrip?.travelers || travelers,
      });
      baseItinerary = initialItin.data.itinerary;
    }

    const modRes = await runItineraryPlanningAgent({
      destinationNameOrSlug: targetDest,
      durationDays: baseDuration,
      travelers: existingTrip?.travelers || travelers,
      existingItinerary: baseItinerary,
      targetDay: slots.targetDay || 2,
      modificationRequest: slots.modificationRequest || input.message,
    });

    agentsInvolved.add(ITINERARY_AGENT_NAME);
    handledBy = ITINERARY_AGENT_NAME;
    if (modRes.fallbackUsed) {
      fallbackUsed = true;
      fallbackReason = fallbackReason || modRes.fallbackReason;
    }
    executionLogs.push({
      userId: input.userId,
      conversationId: input.userId ? conversationId : undefined,
      intent,
      agentName: modRes.agentName,
      inputSummary: `Modify Day ${slots.targetDay || 2} of ${targetDest}`,
      executionStatus: modRes.fallbackUsed ? 'fallback' : 'success',
      executionDuration: modRes.executionDuration,
      outputSummary: modRes.summary,
      errorMessage: modRes.fallbackReason,
    });

    selectedDestination = modRes.data.destinationName;
    itinerary = modRes.data.itinerary;
    requiresConfirmation = true;
    proposedModification = {
      tripId: existingTrip?._id?.toString(),
      targetDay: modRes.data.targetDay || 2,
      costDelta: modRes.data.costDelta || 0,
      updatedItinerary: modRes.data.itinerary,
    };
    deterministicMessage = modRes.data.explanation;
    factsParts.push(modRes.data.explanation);
  } else if (intent === 'DESTINATION_RESEARCH') {
    const targetDest = selectedDestination || 'Jaipur';
    const researchRes = await runTravelResearchAgent({
      userQuery: input.message,
      destinationNameOrSlug: targetDest,
    });
    agentsInvolved.add(RESEARCH_AGENT_NAME);
    handledBy = RESEARCH_AGENT_NAME;
    if (researchRes.fallbackUsed) {
      fallbackUsed = true;
      fallbackReason = fallbackReason || researchRes.fallbackReason;
    }
    executionLogs.push({
      userId: input.userId,
      conversationId: input.userId ? conversationId : undefined,
      intent,
      agentName: researchRes.agentName,
      inputSummary: `Research ${targetDest}`,
      executionStatus: researchRes.fallbackUsed ? 'fallback' : 'success',
      executionDuration: researchRes.executionDuration,
      outputSummary: researchRes.summary,
      errorMessage: researchRes.fallbackReason,
    });

    selectedDestination = researchRes.data.destinationName;
    research = researchRes.data as unknown as Record<string, unknown>;
    deterministicMessage = researchRes.data.explanation;
    factsParts.push(researchRes.data.explanation);
  } else if (intent === 'PACKING_AND_SUPPORT') {
    const targetDest = selectedDestination || 'Manali';
    const supportRes = await runTravelSupportAgent({
      userQuery: input.message,
      destinationNameOrSlug: targetDest,
      durationDays,
    });
    agentsInvolved.add(SUPPORT_AGENT_NAME);
    handledBy = SUPPORT_AGENT_NAME;
    if (supportRes.fallbackUsed) {
      fallbackUsed = true;
      fallbackReason = fallbackReason || supportRes.fallbackReason;
    }
    executionLogs.push({
      userId: input.userId,
      conversationId: input.userId ? conversationId : undefined,
      intent,
      agentName: supportRes.agentName,
      inputSummary: `Packing checklist for ${targetDest} (${durationDays}d)`,
      executionStatus: supportRes.fallbackUsed ? 'fallback' : 'success',
      executionDuration: supportRes.executionDuration,
      outputSummary: supportRes.summary,
      errorMessage: supportRes.fallbackReason,
    });

    selectedDestination = supportRes.data.destinationName;
    packingChecklist = supportRes.data.packingChecklist;
    deterministicMessage = supportRes.data.explanation;
    factsParts.push(supportRes.data.explanation);
  } else if (intent === 'TRIP_PLANNING') {
    // Full orchestrated multi-agent workflow (sequential destination selection -> parallel specialist agents)
    if (!selectedDestination) {
      const destRes = await runDestinationRecommendationAgent({
        userQuery: input.message,
        budgetLimit,
        durationDays,
        travelers,
        originCity,
        category: slots.categoryPreference,
        limit: 3,
      });
      agentsInvolved.add(DESTINATION_AGENT_NAME);
      if (destRes.fallbackUsed) {
        fallbackUsed = true;
        fallbackReason = fallbackReason || destRes.fallbackReason;
      }
      executionLogs.push({
        userId: input.userId,
        conversationId: input.userId ? conversationId : undefined,
        intent,
        agentName: destRes.agentName,
        inputSummary: `Find destination under ₹${budgetLimit}`,
        executionStatus: destRes.fallbackUsed ? 'fallback' : 'success',
        executionDuration: destRes.executionDuration,
        outputSummary: destRes.summary,
        errorMessage: destRes.fallbackReason,
      });
      recommendations = destRes.data.recommendations;
      selectedDestination = destRes.data.recommendations[0]?.name || 'Goa';
    } else {
      const destRes = await runDestinationRecommendationAgent({
        userQuery: selectedDestination,
        budgetLimit,
        durationDays,
        travelers,
        originCity,
        limit: 3,
      });
      agentsInvolved.add(DESTINATION_AGENT_NAME);
      recommendations = destRes.data.recommendations;
      executionLogs.push({
        userId: input.userId,
        conversationId: input.userId ? conversationId : undefined,
        intent,
        agentName: destRes.agentName,
        inputSummary: `Evaluate ${selectedDestination} against alternatives`,
        executionStatus: destRes.fallbackUsed ? 'fallback' : 'success',
        executionDuration: destRes.executionDuration,
        outputSummary: destRes.summary,
      });
    }

    // Auto-select budget stay tier when balanced exceeds explicit budgetLimit and user did not request comfort
    let effectiveStyle: TravelStyle = travelStyle;
    if (!slots.travelStyle && !input.contextOverrides?.travelStyle && slots.budgetLimit) {
      const probeBalanced = await runBudgetOptimizationAgent({
        userQuery: input.message,
        destinationNameOrSlug: selectedDestination,
        durationDays,
        travelers,
        originCity,
        travelStyle: 'balanced',
        transportMode,
        budgetLimit,
      });
      if (!probeBalanced.data.calculation.withinBudget) {
        effectiveStyle = 'budget';
      }
    }

    // Parallel execution of Budget, Itinerary, Research, and Support agents
    const [budgetRes, itinRes, researchRes, supportRes] = await Promise.all([
      runBudgetOptimizationAgent({
        userQuery: input.message,
        destinationNameOrSlug: selectedDestination,
        durationDays,
        travelers,
        originCity,
        travelStyle: effectiveStyle,
        transportMode,
        budgetLimit,
      }),
      runItineraryPlanningAgent({
        destinationNameOrSlug: selectedDestination,
        durationDays,
        travelers,
        preferences: slots.categoryPreference ? [slots.categoryPreference] : [],
        budgetTier: effectiveStyle,
      }),
      runTravelResearchAgent({
        userQuery: input.message,
        destinationNameOrSlug: selectedDestination,
      }),
      runTravelSupportAgent({
        userQuery: input.message,
        destinationNameOrSlug: selectedDestination,
        durationDays,
      }),
    ]);

    for (const r of [budgetRes, itinRes, researchRes, supportRes]) {
      agentsInvolved.add(r.agentName);
      if (r.fallbackUsed) {
        fallbackUsed = true;
        fallbackReason = fallbackReason || r.fallbackReason;
      }
      executionLogs.push({
        userId: input.userId,
        conversationId: input.userId ? conversationId : undefined,
        intent,
        agentName: r.agentName,
        inputSummary: `${selectedDestination}, ${durationDays}d, ₹${budgetLimit}`,
        executionStatus: r.fallbackUsed ? 'fallback' : 'success',
        executionDuration: r.executionDuration,
        outputSummary: r.summary,
        errorMessage: r.fallbackReason,
      });
    }

    const calc = budgetRes.data.calculation;
    selectedDestination = calc.destinationName;
    budgetBreakdown = {
      ...calc.expenses,
      perPersonTotal: calc.perPersonTotal,
      withinBudget: calc.withinBudget,
      overBudgetBy: calc.overBudgetBy,
      alternatives: calc.alternatives,
    };
    itinerary = itinRes.data.itinerary;
    research = researchRes.data as unknown as Record<string, unknown>;
    packingChecklist = supportRes.data.packingChecklist;
    requiresConfirmation = true;
    handledBy = `AI Orchestrator (${Array.from(agentsInvolved).length} Agents)`;

    proposedTripDraft = {
      title: `${durationDays}-Day ${calc.destinationName} Trip`,
      destinationSlug: calc.destinationSlug,
      destinationName: calc.destinationName,
      originCity: calc.originCity,
      durationDays,
      travelers,
      budgetLimit,
      budgetCurrency: 'INR',
      travelStyle: effectiveStyle,
      transportMode,
      expenses: calc.expenses,
      itinerary: itinRes.data.itinerary,
      packingList: supportRes.data.packingChecklist,
      researchSummary: {
        bestTimeToVisit: researchRes.data.bestTimeToVisit,
        culturalNote: researchRes.data.culturalInfo,
        transportGuidance: researchRes.data.transportGuidance,
        precautions: researchRes.data.precautions,
      },
      aiGenerated: true,
    };

    deterministicMessage = `I have prepared a ${durationDays}-day travel plan for ${calc.destinationName} (${travelers} traveler${travelers > 1 ? 's' : ''} from ${calc.originCity}). Estimated total cost is ₹${calc.expenses.total.toLocaleString('en-IN')} (${calc.withinBudget ? 'within' : `exceeds by ₹${calc.overBudgetBy.toLocaleString('en-IN')}`} your ₹${budgetLimit.toLocaleString('en-IN')} budget), paired with a zone-grouped itinerary, destination notes, and a ${supportRes.data.packingChecklist.length}-item packing checklist. Review and confirm when ready to save.`;
    factsParts.push(budgetRes.data.explanation, itinRes.data.explanation);
  } else {
    // GENERAL_ASSISTANT
    deterministicMessage =
      'I can help you discover destinations in India, optimize your trip budget in INR, build day-wise itineraries, research local culture and seasons, or prepare a packing checklist. Try asking: "Plan a 4-day Goa trip under ₹20,000" or "Suggest mountain destinations under ₹12,000".';
    factsParts.push(deterministicMessage);
  }

  // Final synthesis via Travel Assistant Agent when multi-agent facts exist
  let finalMessage = deterministicMessage;
  if (intent === 'TRIP_PLANNING' && factsParts.length > 0) {
    const synth = await runTravelAssistantSynthesis({
      userMessage: input.message,
      intent,
      factsSummary: factsParts.join('\n'),
      deterministicMessage,
    });
    finalMessage = synth.data.message;
  }

  const estimatedBudget =
    (budgetBreakdown?.total as number | undefined) ??
    (recommendations[0] as { estimatedCost?: number } | undefined)?.estimatedCost;

  const validated = validateAndSanitizeOrchestratedResponse({
    success: true,
    conversationId,
    intent,
    agentsInvolved: Array.from(agentsInvolved),
    handledBy,
    fallbackUsed,
    fallbackReason,
    requiresConfirmation,
    response: {
      message: finalMessage,
      destination: selectedDestination,
      destinationSlug:
        (proposedTripDraft?.destinationSlug as string | undefined) ||
        selectedDestination?.toLowerCase().replace(/\s+/g, '-'),
      duration: durationDays,
      travelers,
      originCity,
      estimatedBudget,
      budgetLimit,
      budgetCurrency: 'INR',
      budgetBreakdown,
      recommendations,
      itinerary,
      research,
      packingChecklist,
      suggestions: buildSuggestionsForIntent(intent, selectedDestination),
      proposedTripDraft,
      proposedModification,
    },
  });

  if (input.userId) {
    await saveMessage({
      userId: input.userId,
      conversationId,
      role: 'assistant',
      content: validated.response.message,
      agentName: handledBy,
      agentsInvolved: validated.agentsInvolved,
      intent,
      structuredData: validated.response as unknown as Record<string, unknown>,
      fallbackUsed,
    });
    await recordAgentExecutions(executionLogs);
  }

  return validated;
}
