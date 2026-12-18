import { IPackingItem } from '../../models/Trip.js';
import {
  buildSupportPrompt,
  TRAVEL_SUPPORT_SYSTEM_PROMPT,
} from '../prompts/supportPrompt.js';
import { generateTextWithProvider } from '../providers/providerFactory.js';
import { findDestinationByNameOrSlug } from '../tools/destinationSearchTool.js';
import { AgentResult } from './travelAssistantAgent.js';

export const SUPPORT_AGENT_NAME = 'Travel Support Agent';

export interface TravelSupportOutput {
  destinationName: string;
  durationDays: number;
  packingChecklist: IPackingItem[];
  preDepartureTips: string[];
  explanation: string;
}

export function buildRuleBasedPackingChecklist(params: {
  tags: string[];
  durationDays: number;
}): IPackingItem[] {
  const days = Math.max(1, params.durationDays || 3);
  const tags = new Set(params.tags.map((t) => t.toLowerCase()));

  const items: IPackingItem[] = [
    { category: 'Documents & Essentials', item: 'Government photo ID (Aadhaar / Driving License / Passport)', essential: true, packed: false },
    { category: 'Documents & Essentials', item: 'Confirmed train/bus/flight & stay booking PDFs (offline copy)', essential: true, packed: false },
    { category: 'Documents & Essentials', item: 'UPI + ₹1,500–₹2,500 emergency small-denomination cash', essential: true, packed: false },
    { category: 'Documents & Essentials', item: '10,000+ mAh power bank & charging cables', essential: true, packed: false },
    { category: 'Clothing', item: `${Math.min(days + 1, 7)} sets of breathable daily outfits`, essential: true, packed: false },
    { category: 'Health & Hygiene', item: 'Basic personal first-aid (ORS, pain relief, band-aids, motion-sickness tabs)', essential: true, packed: false },
    { category: 'Health & Hygiene', item: 'Reusable 1L insulated water bottle & hand sanitizer', essential: true, packed: false },
  ];

  if (tags.has('cold-weather') || tags.has('snow-possible') || tags.has('mountain') || tags.has('cool-weather')) {
    items.push(
      { category: 'Mountain & Cold Layers', item: 'Insulated windproof jacket or fleece outer layer', essential: true, packed: false },
      { category: 'Mountain & Cold Layers', item: 'Thermal base layer & woollen socks (especially Oct–Mar)', essential: tags.has('cold-weather'), packed: false },
      { category: 'Mountain & Cold Layers', item: 'High-grip walking or trekking shoes', essential: true, packed: false },
      { category: 'Health & Hygiene', item: 'SPF 30+ lip balm and cold cream for high-altitude dryness', essential: false, packed: false }
    );
  }

  if (tags.has('coastal') || tags.has('beach') || tags.has('tropical') || tags.has('humid')) {
    items.push(
      { category: 'Coastal & Tropical Gear', item: 'Lightweight linen/cotton shirts & quick-dry swimwear', essential: true, packed: false },
      { category: 'Coastal & Tropical Gear', item: 'SPF 50 broad-spectrum sunscreen & polarized sunglasses', essential: true, packed: false },
      { category: 'Coastal & Tropical Gear', item: 'Waterproof phone pouch & flip-flops', essential: false, packed: false },
      { category: 'Health & Hygiene', item: 'Mosquito repellent cream for dusk shorelines & backwaters', essential: true, packed: false }
    );
  }

  if (tags.has('rain-ready')) {
    items.push({ category: 'Weather Protection', item: 'Compact folding umbrella or packable rain poncho', essential: true, packed: false });
  }

  if (tags.has('modest-attire') || tags.has('spiritual') || tags.has('heritage')) {
    items.push({ category: 'Cultural & Temple Prep', item: 'Light scarf/stole and slip-on footwear for temple/fort courtyards', essential: false, packed: false });
  }

  return items;
}

export async function runTravelSupportAgent(params: {
  userQuery: string;
  destinationNameOrSlug?: string;
  durationDays?: number;
}): Promise<AgentResult<TravelSupportOutput>> {
  const startedAt = Date.now();
  const destination = params.destinationNameOrSlug
    ? await findDestinationByNameOrSlug(params.destinationNameOrSlug)
    : null;

  const destinationName = destination?.name || params.destinationNameOrSlug || 'your trip';
  const durationDays = params.durationDays || 4;
  const tags = destination?.packingTags || ['walking'];

  const packingChecklist = buildRuleBasedPackingChecklist({ tags, durationDays });
  const preDepartureTips = [
    'Download offline maps for hill passes, coves, and rural transit zones.',
    'Keep digital and physical copies of ID ready for hotel check-ins and two-wheeler rentals.',
    'Review saved itinerary timings and confirm local transport one evening prior.',
  ];

  const deterministicExplanation = `Prepared a ${packingChecklist.length}-item packing checklist for ${durationDays} days in ${destinationName} tailored to ${tags.join(', ')} conditions, plus key pre-departure reminders.`;

  try {
    const aiRes = await generateTextWithProvider({
      systemInstruction: TRAVEL_SUPPORT_SYSTEM_PROMPT,
      prompt: buildSupportPrompt({
        userQuery: params.userQuery,
        destinationName,
        durationDays,
        checklistCount: packingChecklist.length,
        tags,
      }),
      timeoutMs: 14000,
    });

    return {
      agentName: SUPPORT_AGENT_NAME,
      data: {
        destinationName,
        durationDays,
        packingChecklist,
        preDepartureTips,
        explanation: aiRes.text,
      },
      summary: `Generated ${packingChecklist.length}-item checklist for ${destinationName} (${durationDays} days).`,
      fallbackUsed: false,
      executionDuration: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      agentName: SUPPORT_AGENT_NAME,
      data: {
        destinationName,
        durationDays,
        packingChecklist,
        preDepartureTips,
        explanation: deterministicExplanation,
      },
      summary: `Generated rule-based ${packingChecklist.length}-item checklist for ${destinationName}.`,
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : 'AI provider unavailable',
      executionDuration: Date.now() - startedAt,
    };
  }
}
