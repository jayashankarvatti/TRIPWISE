import {
  buildAssistantSlotPrompt,
  buildAssistantSynthesisPrompt,
  TRAVEL_ASSISTANT_SYSTEM_PROMPT,
} from '../prompts/travelAssistantPrompt.js';
import {
  generateStructuredWithProvider,
  generateTextWithProvider,
} from '../providers/providerFactory.js';
import { TravelIntent } from '../validators/aiResponseValidator.js';

export const TRAVEL_ASSISTANT_AGENT_NAME = 'Travel Assistant Agent';

export interface ExtractedTravelSlots {
  intent: TravelIntent;
  destination?: string;
  originCity?: string;
  durationDays?: number;
  travelers?: number;
  budgetLimit?: number;
  travelStyle?: 'budget' | 'balanced' | 'comfort';
  transportMode?: 'train' | 'bus' | 'flight';
  categoryPreference?: string;
  targetDay?: number;
  modificationRequest?: string;
  needsClarification: boolean;
  clarificationQuestion?: string;
}

export interface AgentResult<T> {
  agentName: string;
  data: T;
  summary: string;
  fallbackUsed: boolean;
  fallbackReason?: string;
  executionDuration: number;
}

const SLOT_SCHEMA = {
  type: 'object',
  properties: {
    intent: {
      type: 'string',
      enum: [
        'TRIP_PLANNING',
        'DESTINATION_DISCOVERY',
        'BUDGET_OPTIMIZATION',
        'ITINERARY_GENERATION',
        'ITINERARY_MODIFICATION',
        'DESTINATION_RESEARCH',
        'PACKING_AND_SUPPORT',
        'GENERAL_ASSISTANT',
      ],
    },
    destination: { type: 'string' },
    originCity: { type: 'string' },
    durationDays: { type: 'integer' },
    travelers: { type: 'integer' },
    budgetLimit: { type: 'number' },
    travelStyle: { type: 'string', enum: ['budget', 'balanced', 'comfort'] },
    transportMode: { type: 'string', enum: ['train', 'bus', 'flight'] },
    categoryPreference: { type: 'string' },
    targetDay: { type: 'integer' },
    modificationRequest: { type: 'string' },
    needsClarification: { type: 'boolean' },
    clarificationQuestion: { type: 'string' },
  },
  required: ['intent', 'needsClarification'],
};

const KNOWN_DESTINATIONS = ['Goa', 'Ooty', 'Jaipur', 'Manali', 'Alleppey', 'Rishikesh', 'Udaipur', 'Coorg'];
const KNOWN_HUBS = ['Bengaluru', 'Bangalore', 'Mumbai', 'Delhi', 'Chennai', 'Hyderabad', 'Kolkata', 'Chandigarh'];

export async function runTravelAssistantExtraction(params: {
  message: string;
  historySummary: string;
  activeContext: Record<string, unknown>;
  availableDestinations: string[];
}): Promise<AgentResult<ExtractedTravelSlots>> {
  const startedAt = Date.now();
  const prompt = buildAssistantSlotPrompt(params);

  try {
    const aiRes = await generateStructuredWithProvider<ExtractedTravelSlots>({
      systemInstruction: TRAVEL_ASSISTANT_SYSTEM_PROMPT,
      prompt,
      schema: SLOT_SCHEMA,
      timeoutMs: 14000,
    });

    const slots = aiRes.structured!;
    const merged: ExtractedTravelSlots = {
      intent: slots.intent,
      destination: slots.destination || (params.activeContext.destination as string | undefined),
      originCity: slots.originCity || (params.activeContext.originCity as string | undefined),
      durationDays: slots.durationDays || (params.activeContext.durationDays as number | undefined),
      travelers: slots.travelers || (params.activeContext.travelers as number | undefined),
      budgetLimit: slots.budgetLimit || (params.activeContext.budgetLimit as number | undefined),
      travelStyle: slots.travelStyle || (params.activeContext.travelStyle as 'budget' | 'balanced' | 'comfort' | undefined),
      transportMode: slots.transportMode,
      categoryPreference: slots.categoryPreference,
      targetDay: slots.targetDay,
      modificationRequest: slots.modificationRequest,
      needsClarification: Boolean(slots.needsClarification),
      clarificationQuestion: slots.clarificationQuestion,
    };

    return {
      agentName: TRAVEL_ASSISTANT_AGENT_NAME,
      data: merged,
      summary: `Classified intent=${merged.intent}${merged.destination ? `, destination=${merged.destination}` : ''}`,
      fallbackUsed: false,
      executionDuration: Date.now() - startedAt,
    };
  } catch (err) {
    const fallbackSlots = deterministicExtractSlots(params.message, params.activeContext);
    return {
      agentName: TRAVEL_ASSISTANT_AGENT_NAME,
      data: fallbackSlots,
      summary: `Deterministic NLU extracted intent=${fallbackSlots.intent}`,
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : 'AI provider unavailable',
      executionDuration: Date.now() - startedAt,
    };
  }
}

export async function runTravelAssistantSynthesis(params: {
  userMessage: string;
  intent: TravelIntent;
  factsSummary: string;
  deterministicMessage: string;
}): Promise<AgentResult<{ message: string }>> {
  const startedAt = Date.now();
  try {
    const aiRes = await generateTextWithProvider({
      systemInstruction: TRAVEL_ASSISTANT_SYSTEM_PROMPT,
      prompt: buildAssistantSynthesisPrompt({
        userMessage: params.userMessage,
        intent: params.intent,
        factsSummary: params.factsSummary,
      }),
      timeoutMs: 14000,
    });

    return {
      agentName: TRAVEL_ASSISTANT_AGENT_NAME,
      data: { message: aiRes.text },
      summary: 'Synthesized conversational summary from verified agent outputs.',
      fallbackUsed: false,
      executionDuration: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      agentName: TRAVEL_ASSISTANT_AGENT_NAME,
      data: { message: params.deterministicMessage },
      summary: 'Used deterministic template summary for coordinated response.',
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : 'AI provider unavailable',
      executionDuration: Date.now() - startedAt,
    };
  }
}

export function deterministicExtractSlots(
  message: string,
  activeContext: Record<string, unknown>
): ExtractedTravelSlots {
  const lower = message.toLowerCase();

  // Destination match
  const matchedDest =
    KNOWN_DESTINATIONS.find((d) => lower.includes(d.toLowerCase())) ||
    (activeContext.destination as string | undefined);

  // Origin match ("from <city>")
  let originCity = activeContext.originCity as string | undefined;
  for (const hub of KNOWN_HUBS) {
    if (new RegExp(`from\\s+${hub.toLowerCase()}`, 'i').test(lower)) {
      originCity = hub === 'Bangalore' ? 'Bengaluru' : hub;
      break;
    }
  }

  // Duration match ("4-day", "4 days", "five days")
  let durationDays = activeContext.durationDays as number | undefined;
  const dayMatch = lower.match(/(\d{1,2})\s*-?\s*days?/i);
  if (dayMatch) {
    durationDays = Math.min(21, Math.max(1, parseInt(dayMatch[1], 10)));
  } else if (/\bfive\s+days?\b/.test(lower)) {
    durationDays = 5;
  } else if (/\bfour\s+days?\b/.test(lower)) {
    durationDays = 4;
  } else if (/\bthree\s+days?\b/.test(lower)) {
    durationDays = 3;
  } else if (/\btwo\s+days?\b/.test(lower)) {
    durationDays = 2;
  }

  // Travelers match
  let travelers = activeContext.travelers as number | undefined;
  const travMatch = lower.match(/(\d{1,2})\s*(?:people|persons|travelers|travellers|guests|friends)/i);
  if (travMatch) {
    travelers = Math.min(20, Math.max(1, parseInt(travMatch[1], 10)));
  } else if (/\bcouple\b|\b2 of us\b|\btwo of us\b/.test(lower)) {
    travelers = 2;
  } else if (/\bsolo\b|\balone\b/.test(lower)) {
    travelers = 1;
  } else if (/\bfamily\b/.test(lower)) {
    travelers = 4;
  }

  // Budget match ("under 20000", "₹15,000", "12k")
  let budgetLimit = activeContext.budgetLimit as number | undefined;
  const kMatch = lower.match(/(?:rs\.?|₹|inr|under|within|budget\s*(?:of|is)?)\s*(\d{1,3})\s*k\b/i);
  const numMatch = lower.match(/(?:rs\.?|₹|inr|under|within|budget\s*(?:of|is)?)\s*([\d,]{4,7})/i);
  if (kMatch) {
    budgetLimit = parseInt(kMatch[1], 10) * 1000;
  } else if (numMatch) {
    budgetLimit = parseInt(numMatch[1].replace(/,/g, ''), 10);
  }

  // Category preference
  let categoryPreference: string | undefined;
  if (/mountain|hill|snow|trek|valley|cold/.test(lower)) categoryPreference = 'mountain';
  else if (/beach|coast|sea|island|shore/.test(lower)) categoryPreference = 'coastal';
  else if (/heritage|fort|palace|history|royal/.test(lower)) categoryPreference = 'heritage';
  else if (/backwater|lake|houseboat|lagoon/.test(lower)) categoryPreference = 'backwaters';
  else if (/spiritual|yoga|temple|ghat|ashram/.test(lower)) categoryPreference = 'spiritual';

  // Travel style & transport mode
  let travelStyle: 'budget' | 'balanced' | 'comfort' | undefined = activeContext.travelStyle as
    | 'budget'
    | 'balanced'
    | 'comfort'
    | undefined;
  if (/luxury|comfort|resort/.test(lower)) travelStyle = 'comfort';
  else if (/cheap|budget|backpack|affordable/.test(lower)) travelStyle = 'budget';

  let transportMode: 'train' | 'bus' | 'flight' | undefined;
  if (/flight|fly|plane/.test(lower)) transportMode = 'flight';
  else if (/bus|volvo/.test(lower)) transportMode = 'bus';
  else if (/train|rail/.test(lower)) transportMode = 'train';

  // Target day for modifications
  let targetDay: number | undefined;
  const targetDayMatch = lower.match(/day\s*(\d{1,2})|(?:first|1st)\s*day|(?:second|2nd)\s*day|(?:third|3rd)\s*day/i);
  if (targetDayMatch) {
    if (targetDayMatch[1]) targetDay = parseInt(targetDayMatch[1], 10);
    else if (/first|1st/.test(targetDayMatch[0])) targetDay = 1;
    else if (/second|2nd/.test(targetDayMatch[0])) targetDay = 2;
    else if (/third|3rd/.test(targetDayMatch[0])) targetDay = 3;
  }

  // Intent classification
  let intent: TravelIntent = 'GENERAL_ASSISTANT';
  let needsClarification = false;
  let clarificationQuestion: string | undefined;

  if (/replace|modify|change|swap|update.*(?:day|itinerary|schedule)/i.test(lower)) {
    intent = 'ITINERARY_MODIFICATION';
  } else if (/pack|checklist|bring|wear|luggage|pre-departure|faq|how to use/i.test(lower)) {
    intent = 'PACKING_AND_SUPPORT';
  } else if (/exceed|over\s*budget|reduce|save\s*money|cheaper|breakdown|cost|expense|budget/i.test(lower) && matchedDest && !/plan\s+a|suggest|recommend/i.test(lower)) {
    intent = 'BUDGET_OPTIMIZATION';
  } else if (/itinerary|day-?wise|schedule|day\s*1/i.test(lower)) {
    intent = 'ITINERARY_GENERATION';
  } else if (/best time|weather|culture|food|safe|precaution|transport|how to reach|tell me about|research|highlights/i.test(lower)) {
    intent = 'DESTINATION_RESEARCH';
  } else if (/suggest|recommend|where\s*(?:should|can)\s*i\s*go|places?\s*(?:under|within|near|with)|destinations?/i.test(lower)) {
    intent = 'DESTINATION_DISCOVERY';
  } else if (/plan\s+(?:a|my)?\s*.*trip|plan.*(?:day|under|to)|trip\s+to/i.test(lower) || (matchedDest && durationDays)) {
    intent = 'TRIP_PLANNING';
  } else if ((categoryPreference || budgetLimit) && !matchedDest && !durationDays && !travelers) {
    intent = 'GENERAL_ASSISTANT';
    needsClarification = true;
    clarificationQuestion = `Great! I can help you find a ${categoryPreference || 'great'} destination${budgetLimit ? ` within ₹${budgetLimit.toLocaleString('en-IN')}` : ''}. How many days are you planning to travel, and how many people will be joining?`;
  } else if (matchedDest) {
    intent = 'TRIP_PLANNING';
  }

  return {
    intent,
    destination: matchedDest,
    originCity,
    durationDays,
    travelers,
    budgetLimit,
    travelStyle,
    transportMode,
    categoryPreference,
    targetDay: targetDay || 2,
    modificationRequest: intent === 'ITINERARY_MODIFICATION' ? message : undefined,
    needsClarification,
    clarificationQuestion,
  };
}
