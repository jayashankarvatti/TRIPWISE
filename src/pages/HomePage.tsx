import React, { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useAIAssistant } from '../context/AIAssistantContext';
import { DestinationItem, PageRoute } from '../types/tripwise';
import { DestinationImage } from '../components/DestinationImage';

interface HomePageProps {
  destinations: DestinationItem[];
  onNavigate: (page: PageRoute) => void;
  onSelectDestinationForPlanner: (destName: string) => void;
}

const SIX_AGENTS = [
  {
    num: '01',
    name: 'Travel Assistant Agent',
    role: 'Understands natural-language goals, asks for missing trip details, and translates multi-agent findings into clear guidance.',
    prompt: 'I want to travel somewhere with mountains within ₹10,000.',
  },
  {
    num: '02',
    name: 'Destination Recommendation Agent',
    role: 'Scores and ranks destinations from the TripWise MongoDB catalog against your budget, duration, and travel preferences.',
    prompt: 'Suggest destinations under ₹12,000 for a couple.',
  },
  {
    num: '03',
    name: 'Budget Optimization Agent',
    role: 'Runs deterministic INR calculations across transit, stays, food, and sightseeing, then identifies high-impact savings.',
    prompt: 'My Goa trip is exceeding my ₹15,000 budget.',
  },
  {
    num: '04',
    name: 'Itinerary Planning Agent',
    role: 'Organizes curated attractions by geographic zone with meal windows, rest periods, and confirmation-gated updates.',
    prompt: 'Create a 3-day itinerary for Ooty.',
  },
  {
    num: '05',
    name: 'Travel Research Agent',
    role: 'Surfaces best-visit seasons, cultural context, transit tips, and precautions—separating stored references from live weather.',
    prompt: 'What is the best time to visit Jaipur and local transport tips?',
  },
  {
    num: '06',
    name: 'Travel Support Agent',
    role: 'Generates climate- and duration-aware packing checklists, pre-departure steps, and guidance for saved trips.',
    prompt: 'I am travelling to Manali for five days. What should I pack?',
  },
];

export function HomePage({
  destinations,
  onNavigate,
  onSelectDestinationForPlanner,
}: HomePageProps) {
  const { openWithPrompt } = useAIAssistant();
  const [heroPrompt, setHeroPrompt] = useState('');

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroPrompt.trim() || 'Plan a 4-day Goa trip under ₹20,000';
    openWithPrompt(q);
  };

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div className="space-y-5">
              <div className="text-xs font-medium text-sky-700 tracking-wide">
                Multi-Agent Travel Planning · MongoDB Grounded
              </div>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 font-display leading-[1.1] text-balance">
                Plan smarter trips with six coordinated travel specialists
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                TripWise connects natural-language trip planning with deterministic INR budget math,
                curated destination catalogs, zone-grouped itineraries, and personalized packing
                support through one central AI Orchestrator.
              </p>

              <form onSubmit={handleHeroSubmit} className="pt-2 space-y-3 max-w-xl">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={heroPrompt}
                    onChange={(e) => setHeroPrompt(e.target.value)}
                    placeholder="Try: Plan a 4-day Goa trip under ₹20,000"
                    className="flex-1 px-4 py-3 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:bg-white focus:border-sky-700"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Ask Orchestrator</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <button
                    type="button"
                    onClick={() => onNavigate('planner')}
                    className="text-sky-700 font-medium hover:underline cursor-pointer"
                  >
                    Open structured Trip Planner
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('explore')}
                    className="text-slate-600 hover:text-slate-900 hover:underline cursor-pointer"
                  >
                    Browse 8 curated destinations
                  </button>
                </div>
              </form>
            </div>

            {/* Grounded quick metrics strip */}
            <div className="grid grid-cols-3 gap-6 pt-8 mt-8 border-t border-slate-200">
              <div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">6</div>
                <div className="text-xs text-slate-500 mt-0.5">Specialized AI agents</div>
              </div>
              <div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {destinations.length || 8}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">MongoDB destinations</div>
              </div>
              <div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">100%</div>
                <div className="text-xs text-slate-500 mt-0.5">Deterministic INR math</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[360px] rounded-2xl overflow-hidden border border-slate-200">
              <img
                src="/src/assets/images/hero_travel_hills_1797583433381.jpg"
                alt="Misty Nilgiri mountain tea estates in India at sunrise"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent flex items-end p-6">
                <div className="text-white">
                  <div className="text-xs text-slate-200">
                    Orchestrated Planning · Grounded Pricing · Confirm Before Save
                  </div>
                  <div className="text-lg font-semibold font-display mt-1">
                    Nilgiris, Goa, Jaipur, Manali & Kerala Backwaters
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Six Specialized Agents Architecture */}
      <section className="border-t border-slate-200 bg-slate-50/70 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-display text-balance">
              One central orchestrator, six focused responsibilities
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Instead of a single generic chatbot, TripWise classifies your intent, selects only
              the agents required, runs independent specialists in parallel, and validates every
              output against backend records.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {SIX_AGENTS.map((agent) => (
              <div
                key={agent.num}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-mono text-sky-700 font-semibold mb-1.5">
                    {agent.num}.
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 font-display">
                    {agent.name}
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{agent.role}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openWithPrompt(agent.prompt)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 hover:text-sky-800 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Try: “{agent.prompt}”</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Curated Destinations */}
      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 font-display">
              Curated destinations in MongoDB
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Every recommendation, budget calculation, and itinerary draws directly from these
              verified attraction and pricing profiles.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="text-sm font-medium text-sky-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explore all destinations
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {destinations.slice(0, 6).map((dest) => (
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
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-500 capitalize">
                    {dest.region} India · {dest.category} · {dest.idealDurationDays.min}–
                    {dest.idealDurationDays.max} days
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 font-display mt-1">
                    {dest.name}, {dest.state}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{dest.tagline}</p>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-600">
                    From{' '}
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      ₹{dest.costPerDay.budget.accommodationPerNight.toLocaleString('en-IN')}
                    </span>
                    /night
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openWithPrompt(`Tell me about ${dest.name} culture, best season, and precautions`)}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Research
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectDestinationForPlanner(dest.name)}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors cursor-pointer"
                    >
                      Plan Trip
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
