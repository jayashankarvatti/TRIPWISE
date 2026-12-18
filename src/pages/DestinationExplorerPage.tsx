import React, { useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAIAssistant } from '../context/AIAssistantContext';
import { DestinationItem, ScoredRecommendation } from '../types/tripwise';
import { DestinationImage } from '../components/DestinationImage';
import { AgentIndicator } from '../components/ai/AgentIndicator';

interface DestinationExplorerPageProps {
  destinations: DestinationItem[];
  onSelectForPlanner: (destName: string) => void;
}

const CATEGORIES = ['all', 'mountain', 'coastal', 'heritage', 'backwaters', 'spiritual'];

export function DestinationExplorerPage({
  destinations,
  onSelectForPlanner,
}: DestinationExplorerPageProps) {
  const { authFetch } = useAuth();
  const { openWithPrompt } = useAIAssistant();

  const [category, setCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [budgetLimit, setBudgetLimit] = useState(12000);
  const [durationDays, setDurationDays] = useState(3);
  const [travelers, setTravelers] = useState(2);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiFallback, setAiFallback] = useState(false);
  const [aiRanked, setAiRanked] = useState<ScoredRecommendation[] | null>(null);

  const filteredDestinations = destinations.filter((d) => {
    const catMatch = category === 'all' || d.category === category;
    const q = searchQuery.trim().toLowerCase();
    const textMatch =
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.state.toLowerCase().includes(q) ||
      d.tagline.toLowerCase().includes(q);
    return catMatch && textMatch;
  });

  const handleRunRecommendationAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiLoading(true);
    try {
      const res = await authFetch('/api/ai/recommend-destinations', {
        method: 'POST',
        body: JSON.stringify({
          query: searchQuery.trim() || `Suggest ${category === 'all' ? '' : category} destinations under ₹${budgetLimit}`,
          budgetLimit,
          durationDays,
          travelers,
          category: category === 'all' ? undefined : category,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAiSummary(data.response.message);
        setAiRanked(data.response.recommendations || []);
        setAiFallback(Boolean(data.fallbackUsed));
      }
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">
            Destination Explorer
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Filter curated destinations or invoke the Destination Recommendation Agent to score
            budget compatibility against MongoDB pricing.
          </p>
        </div>
      </div>

      {/* Filter & AI Budget Match Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium capitalize rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  category === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat === 'all' ? 'All Destinations' : cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search city, state, vibe…"
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
            />
          </div>
        </div>

        <form
          onSubmit={handleRunRecommendationAgent}
          className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Max Budget (₹ INR)
            </label>
            <input
              type="number"
              min={2000}
              step={500}
              value={budgetLimit}
              onChange={(e) => setBudgetLimit(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Days</label>
            <input
              type="number"
              min={1}
              max={14}
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Travelers</label>
            <input
              type="number"
              min={1}
              max={12}
              value={travelers}
              onChange={(e) => setTravelers(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
            />
          </div>
          <div className="lg:col-span-2 flex gap-2">
            <button
              type="submit"
              disabled={aiLoading}
              className="flex-1 py-2 px-4 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {aiLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Rank Destinations with AI Agent</span>
            </button>
            {aiRanked && (
              <button
                type="button"
                onClick={() => {
                  setAiRanked(null);
                  setAiSummary(null);
                }}
                className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      {/* AI Ranked Results */}
      {aiRanked && aiSummary && (
        <section className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4">
          <AgentIndicator
            handledBy="Destination Recommendation Agent"
            fallbackUsed={aiFallback}
          />
          <p className="text-sm text-slate-700 leading-relaxed">{aiSummary}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {aiRanked.map((rec) => (
              <div
                key={rec.slug}
                className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-base font-semibold text-slate-900 font-display">
                      {rec.name}, {rec.state}
                    </h3>
                    <span className="text-sm font-mono font-semibold text-sky-700 tabular-nums">
                      Score {rec.recommendationScore}/100
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {rec.category} · Best time: {rec.bestTimeToVisit}
                  </p>
                  <p className="text-sm text-slate-600 mt-2">{rec.suitabilitySummary}</p>
                  <div className="mt-2 text-[11px] font-mono text-slate-500 tabular-nums">
                    Budget fit {rec.scoreBreakdown.budgetFit}/40 · Preference{' '}
                    {rec.scoreBreakdown.preferenceMatch}/25 · Duration{' '}
                    {rec.scoreBreakdown.durationFit}/20
                  </div>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
                    Est. ₹{rec.estimatedCost.toLocaleString('en-IN')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectForPlanner(rec.name)}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
                  >
                    Plan {rec.name}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDestinations.map((dest) => (
          <article
            key={dest.slug}
            className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
          >
            <DestinationImage
              src={dest.imageUrl}
              alt={`${dest.name}, ${dest.state}`}
              name={dest.name}
              region={dest.region}
              category={dest.category}
              className="w-full h-48 object-cover"
            />
            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <div className="text-xs text-slate-500 capitalize">
                  {dest.region} India · {dest.category} · Best: {dest.bestTimeToVisit}
                </div>
                <h2 className="text-lg font-semibold text-slate-900 font-display mt-1">
                  {dest.name}, {dest.state}
                </h2>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{dest.description}</p>
                <div className="mt-3 text-xs text-slate-500">
                  {dest.attractions.length} curated attractions · Ideal{' '}
                  {dest.idealDurationDays.min}–{dest.idealDurationDays.max} days
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="text-xs text-slate-600 font-mono tabular-nums">
                  Budget ₹{dest.costPerDay.budget.accommodationPerNight.toLocaleString('en-IN')}/nt
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openWithPrompt(
                        `Research ${dest.name}: highlights, best time to visit, culture, and precautions`
                      )
                    }
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    AI Research
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectForPlanner(dest.name)}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
                  >
                    Plan Trip
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
