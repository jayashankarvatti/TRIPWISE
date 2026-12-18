import {
  buildResearchPrompt,
  TRAVEL_RESEARCH_SYSTEM_PROMPT,
} from '../prompts/researchPrompt.js';
import { generateTextWithProvider } from '../providers/providerFactory.js';
import { findDestinationByNameOrSlug } from '../tools/destinationSearchTool.js';
import { getDestinationWeatherOrSeasonal, WeatherInfoResult } from '../tools/weatherResearchTool.js';
import { AgentResult } from './travelAssistantAgent.js';

export const RESEARCH_AGENT_NAME = 'Travel Research Agent';

export interface TravelResearchOutput {
  destinationName: string;
  destinationSlug: string;
  bestTimeToVisit: string;
  avoidMonths: string;
  culturalInfo: string;
  localExperiences: string[];
  transportGuidance: string;
  precautions: string[];
  topAttractions: Array<{ name: string; category: string; zone: string; bestTime: string }>;
  weather: WeatherInfoResult;
  explanation: string;
}

export async function runTravelResearchAgent(params: {
  userQuery: string;
  destinationNameOrSlug: string;
}): Promise<AgentResult<TravelResearchOutput>> {
  const startedAt = Date.now();
  const destination =
    (await findDestinationByNameOrSlug(params.destinationNameOrSlug)) ||
    (await findDestinationByNameOrSlug('jaipur'));

  if (!destination) {
    throw new Error('Destination knowledge record not found.');
  }

  const weather = await getDestinationWeatherOrSeasonal(destination);
  const topAttractions = destination.attractions.slice(0, 5).map((a) => ({
    name: a.name,
    category: a.category,
    zone: a.zone,
    bestTime: a.bestTime,
  }));

  const deterministicExplanation = `${destination.name} (${destination.state}) is best visited during ${destination.bestTimeToVisit}. ${destination.culturalInfo} ${weather.summary} Key guidance: ${destination.transportGuidance}`;

  const outputBase = {
    destinationName: destination.name,
    destinationSlug: destination.slug,
    bestTimeToVisit: destination.bestTimeToVisit,
    avoidMonths: destination.avoidMonths,
    culturalInfo: destination.culturalInfo,
    localExperiences: destination.localExperiences,
    transportGuidance: destination.transportGuidance,
    precautions: destination.precautions,
    topAttractions,
    weather,
  };

  try {
    const aiRes = await generateTextWithProvider({
      systemInstruction: TRAVEL_RESEARCH_SYSTEM_PROMPT,
      prompt: buildResearchPrompt({
        userQuery: params.userQuery,
        destinationRecord: {
          name: destination.name,
          state: destination.state,
          tagline: destination.tagline,
          bestTimeToVisit: destination.bestTimeToVisit,
          avoidMonths: destination.avoidMonths,
          culturalInfo: destination.culturalInfo,
          localExperiences: destination.localExperiences,
          transportGuidance: destination.transportGuidance,
          precautions: destination.precautions,
        },
        weatherInfo: weather,
      }),
      timeoutMs: 14000,
    });

    return {
      agentName: RESEARCH_AGENT_NAME,
      data: { ...outputBase, explanation: aiRes.text },
      summary: `Compiled research profile for ${destination.name} (${weather.sourceType}).`,
      fallbackUsed: false,
      executionDuration: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      agentName: RESEARCH_AGENT_NAME,
      data: { ...outputBase, explanation: deterministicExplanation },
      summary: `Served stored MongoDB travel research for ${destination.name}.`,
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : 'AI provider unavailable',
      executionDuration: Date.now() - startedAt,
    };
  }
}
