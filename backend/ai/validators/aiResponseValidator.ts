import { z } from 'zod';

export const TravelIntentEnum = z.enum([
  'TRIP_PLANNING',
  'DESTINATION_DISCOVERY',
  'BUDGET_OPTIMIZATION',
  'ITINERARY_GENERATION',
  'ITINERARY_MODIFICATION',
  'DESTINATION_RESEARCH',
  'PACKING_AND_SUPPORT',
  'GENERAL_ASSISTANT',
]);

export type TravelIntent = z.infer<typeof TravelIntentEnum>;

export const OrchestratedResponseSchema = z.object({
  success: z.boolean(),
  conversationId: z.string(),
  intent: TravelIntentEnum,
  agentsInvolved: z.array(z.string()).min(1),
  handledBy: z.string().min(1),
  fallbackUsed: z.boolean(),
  fallbackReason: z.string().optional(),
  requiresConfirmation: z.boolean(),
  response: z.object({
    message: z.string().min(1).max(8000),
    destination: z.string().optional(),
    destinationSlug: z.string().optional(),
    duration: z.number().int().min(1).max(21).optional(),
    travelers: z.number().int().min(1).max(20).optional(),
    originCity: z.string().optional(),
    estimatedBudget: z.number().nonnegative().optional(),
    budgetLimit: z.number().nonnegative().optional(),
    budgetCurrency: z.string().default('INR'),
    budgetBreakdown: z
      .object({
        transport: z.number().nonnegative(),
        accommodation: z.number().nonnegative(),
        food: z.number().nonnegative(),
        sightseeing: z.number().nonnegative(),
        miscellaneous: z.number().nonnegative(),
        total: z.number().nonnegative(),
        perPersonTotal: z.number().nonnegative().optional(),
        withinBudget: z.boolean().optional(),
        overBudgetBy: z.number().nonnegative().optional(),
        alternatives: z.array(z.any()).optional(),
      })
      .optional(),
    recommendations: z.array(z.any()).default([]),
    itinerary: z.array(z.any()).default([]),
    research: z.any().optional(),
    packingChecklist: z.array(z.any()).optional(),
    suggestions: z.array(z.string()).default([]),
    proposedTripDraft: z.any().optional(),
    proposedModification: z.any().optional(),
  }),
});

export type ValidatedOrchestratedResponse = z.infer<typeof OrchestratedResponseSchema>;

export function sanitizeText(value: string): string {
  return value.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '').trim();
}

export function validateAndSanitizeOrchestratedResponse(
  payload: unknown
): ValidatedOrchestratedResponse {
  const parsed = OrchestratedResponseSchema.parse(payload);
  return {
    ...parsed,
    response: {
      ...parsed.response,
      message: sanitizeText(parsed.response.message),
      suggestions: parsed.response.suggestions.map(sanitizeText).slice(0, 6),
    },
  };
}
