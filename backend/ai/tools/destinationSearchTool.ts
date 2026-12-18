import { Destination, IDestination } from '../../models/Destination.js';
import { calculateDeterministicBudget } from './budgetCalculatorTool.js';

export interface DestinationSearchParams {
  query?: string;
  category?: string;
  region?: string;
  budgetLimit?: number;
  durationDays?: number;
  travelers?: number;
  originCity?: string;
  preferences?: string[];
  limit?: number;
}

export interface ScoredDestinationRecommendation {
  slug: string;
  name: string;
  state: string;
  region: string;
  category: string;
  tagline: string;
  imageUrl?: string;
  bestTimeToVisit: string;
  idealDurationDays: { min: number; max: number };
  estimatedCost: number;
  perPersonCost: number;
  withinBudget: boolean;
  recommendationScore: number;
  scoreBreakdown: {
    budgetFit: number;
    preferenceMatch: number;
    durationFit: number;
    popularity: number;
  };
  suitabilitySummary: string;
}

export async function searchAndScoreDestinations(
  params: DestinationSearchParams
): Promise<ScoredDestinationRecommendation[]> {
  const filter: Record<string, unknown> = {};
  if (params.category && params.category !== 'all') {
    filter.category = params.category.toLowerCase();
  }
  if (params.region && params.region !== 'all') {
    filter.region = new RegExp(`^${escapeRegex(params.region)}$`, 'i');
  }

  const allDestinations = (await Destination.find(filter).lean()) as unknown as IDestination[];
  const durationDays = Math.max(1, Math.min(21, params.durationDays || 3));
  const travelers = Math.max(1, Math.min(20, params.travelers || 2));
  const originCity = params.originCity || 'Bengaluru';
  const budgetLimit = params.budgetLimit && params.budgetLimit > 0 ? params.budgetLimit : 20000;
  const prefs = (params.preferences || []).map((p) => p.toLowerCase());
  const q = (params.query || '').toLowerCase();

  const scored: ScoredDestinationRecommendation[] = allDestinations.map((dest) => {
    const budgetCalc = calculateDeterministicBudget({
      destination: dest,
      durationDays,
      travelers,
      originCity,
      travelStyle: 'budget',
      transportMode: 'train',
      budgetLimit,
    });

    const standardCalc = calculateDeterministicBudget({
      destination: dest,
      durationDays,
      travelers,
      originCity,
      travelStyle: 'balanced',
      transportMode: 'train',
      budgetLimit,
    });

    // Use standard estimate if it fits budget, otherwise budget tier estimate
    const bestFitEstimate =
      standardCalc.expenses.total <= budgetLimit ? standardCalc.expenses.total : budgetCalc.expenses.total;
    const withinBudget = bestFitEstimate <= budgetLimit;

    // 1. Budget Fit (0 - 40 points)
    let budgetFit = 0;
    if (bestFitEstimate <= budgetLimit) {
      const headroomRatio = (budgetLimit - bestFitEstimate) / Math.max(budgetLimit, 1);
      budgetFit = Math.round(32 + Math.min(8, headroomRatio * 15));
    } else {
      const overrunRatio = (bestFitEstimate - budgetLimit) / Math.max(budgetLimit, 1);
      budgetFit = Math.max(4, Math.round(28 - overrunRatio * 40));
    }

    // 2. Preference / Query Match (0 - 25 points)
    let preferenceMatch = 12;
    const searchable = `${dest.name} ${dest.state} ${dest.category} ${dest.tagline} ${dest.description} ${dest.packingTags.join(' ')}`.toLowerCase();
    const keywords = [...prefs, ...q.split(/\s+/).filter((w) => w.length > 2)];
    let hits = 0;
    for (const kw of keywords) {
      if (searchable.includes(kw)) hits += 1;
      if (dest.category === kw) hits += 2;
      if (kw === 'mountains' && dest.category === 'mountain') hits += 2;
      if ((kw === 'beach' || kw === 'beaches') && dest.category === 'coastal') hits += 2;
    }
    preferenceMatch = Math.min(25, 10 + hits * 4);

    // 3. Duration Fit (0 - 20 points)
    let durationFit = 14;
    if (durationDays >= dest.idealDurationDays.min && durationDays <= dest.idealDurationDays.max) {
      durationFit = 20;
    } else if (Math.abs(durationDays - dest.idealDurationDays.min) <= 1 || Math.abs(durationDays - dest.idealDurationDays.max) <= 1) {
      durationFit = 15;
    } else {
      durationFit = 9;
    }

    // 4. Popularity (0 - 15 points)
    const popularity = Math.round((dest.popularityScore / 100) * 15);
    const totalScore = Math.min(100, budgetFit + preferenceMatch + durationFit + popularity);

    const tierLabel = standardCalc.expenses.total <= budgetLimit ? 'balanced stay' : 'budget-friendly stay & train';
    const suitabilitySummary = withinBudget
      ? `Fits your ₹${budgetLimit.toLocaleString('en-IN')} budget using ${tierLabel} (est. ₹${bestFitEstimate.toLocaleString('en-IN')} total for ${travelers} traveler${travelers > 1 ? 's' : ''}).`
      : `Slightly above ₹${budgetLimit.toLocaleString('en-IN')} at est. ₹${bestFitEstimate.toLocaleString('en-IN')}; trim 1 day or switch travel tier to optimize.`;

    return {
      slug: dest.slug,
      name: dest.name,
      state: dest.state,
      region: dest.region,
      category: dest.category,
      tagline: dest.tagline,
      imageUrl: dest.imageUrl,
      bestTimeToVisit: dest.bestTimeToVisit,
      idealDurationDays: dest.idealDurationDays,
      estimatedCost: bestFitEstimate,
      perPersonCost: Math.round(bestFitEstimate / travelers),
      withinBudget,
      recommendationScore: totalScore,
      scoreBreakdown: {
        budgetFit,
        preferenceMatch,
        durationFit,
        popularity,
      },
      suitabilitySummary,
    };
  });

  scored.sort((a, b) => b.recommendationScore - a.recommendationScore);
  return scored.slice(0, params.limit ?? 5);
}

export async function findDestinationByNameOrSlug(nameOrSlug?: string): Promise<IDestination | null> {
  if (!nameOrSlug) return null;
  const cleaned = nameOrSlug.trim();
  if (!cleaned) return null;
  const doc = await Destination.findOne({
    $or: [
      { slug: cleaned.toLowerCase() },
      { name: new RegExp(`^${escapeRegex(cleaned)}$`, 'i') },
      { name: new RegExp(escapeRegex(cleaned), 'i') },
    ],
  }).lean();
  return (doc as unknown as IDestination) ?? null;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
