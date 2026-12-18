import axios from 'axios';
import { IDestination } from '../../models/Destination.js';

export interface WeatherInfoResult {
  sourceType: 'LIVE_OPENWEATHER_API' | 'STORED_SEASONAL_ESTIMATE';
  summary: string;
  temperatureCelsius?: number;
  condition?: string;
  disclaimer: string;
}

export async function getDestinationWeatherOrSeasonal(
  destination: IDestination
): Promise<WeatherInfoResult> {
  const apiKey = process.env.OPENWEATHER_API_KEY?.trim();
  if (apiKey) {
    try {
      const response = await axios.get('https://api.openweathermap.org/data/2.5/weather', {
        params: {
          q: `${destination.name},IN`,
          appid: apiKey,
          units: 'metric',
        },
        timeout: 4000,
      });
      const temp = response.data?.main?.temp;
      const cond = response.data?.weather?.[0]?.description;
      if (typeof temp === 'number' && typeof cond === 'string') {
        return {
          sourceType: 'LIVE_OPENWEATHER_API',
          summary: `Verified live weather in ${destination.name}: ${Math.round(temp)}°C, ${cond}.`,
          temperatureCelsius: Math.round(temp),
          condition: cond,
          disclaimer: 'Live data retrieved from OpenWeatherMap API.',
        };
      }
    } catch {
      // Fall back cleanly to stored seasonal records without fabricating live weather
    }
  }

  return {
    sourceType: 'STORED_SEASONAL_ESTIMATE',
    summary: `Stored seasonal guidance (${destination.bestTimeToVisit}): ${destination.climateSeasonNote}`,
    disclaimer:
      'Stored TripWise seasonal reference (live weather API key not configured; check live forecast before departure).',
  };
}
