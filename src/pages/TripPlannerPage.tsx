import React, { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAIAssistant } from '../context/AIAssistantContext';
import {
  DestinationItem,
  OrchestratedResponsePayload,
  PageRoute,
} from '../types/tripwise';
import { BudgetOptimizationCard } from '../components/ai/BudgetOptimizationCard';
import { ItineraryPreview } from '../components/ai/ItineraryPreview';
import { PackingChecklist } from '../components/ai/PackingChecklist';
import { AgentIndicator } from '../components/ai/AgentIndicator';

interface TripPlannerPageProps {
  destinations: DestinationItem[];
  initialDestination?: string;
  onTripCreated: (tripId: string) => void;
  onNavigate: (page: PageRoute) => void;
}

export function TripPlannerPage({
  destinations,
  initialDestination,
  onTripCreated,
}: TripPlannerPageProps) {
  const { user, setAuthModalOpen, authFetch } = useAuth();
  const { openWithPrompt } = useAIAssistant();

  const [destination, setDestination] = useState(initialDestination || '');
  const [originCity, setOriginCity] = useState('Bengaluru');
  const [durationDays, setDurationDays] = useState(4);
  const [travelers, setTravelers] = useState(2);
  const [budgetLimit, setBudgetLimit] = useState(20000);
  const [travelStyle, setTravelStyle] = useState<'budget' | 'balanced' | 'comfort'>('balanced');
  const [transportMode, setTransportMode] = useState<'train' | 'bus' | 'flight'>('train');
  const [preferences, setPreferences] = useState('');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [planResult, setPlanResult] = useState<OrchestratedResponsePayload | null>(null);

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await authFetch('/api/ai/plan-trip', {
        method: 'POST',
        body: JSON.stringify({
          destination: destination || undefined,
          originCity,
          durationDays,
          travelers,
          budgetLimit,
          travelStyle,
          transportMode,
          preferences: preferences.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Could not generate orchestrated trip plan.');
      }
      setPlanResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run TripWise Orchestrator.');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveAndSave = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    const draft = planResult?.response?.proposedTripDraft;
    if (!draft) return;

    setSaving(true);
    setError(null);
    try {
      const res = await authFetch('/api/trips', {
        method: 'POST',
        body: JSON.stringify({
          ...draft,
          confirmedByUser: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save trip.');
      }
      onTripCreated(data.trip._id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save trip.');
    } finally {
      setSaving(false);
    }
  };

  const resp = planResult?.response;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">
            Smart Trip Planner
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Coordinate Destination, Budget, Itinerary, Research, and Support agents, then review
            and approve before saving to MongoDB.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            openWithPrompt(
              `Help me plan a ${durationDays}-day ${destination || 'Indian'} trip from ${originCity} for ${travelers} people under ₹${budgetLimit}`
            )
          }
          className="px-4 py-2 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors cursor-pointer"
        >
          Discuss in AI Chat
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Input Form */}
        <form
          onSubmit={handleGeneratePlan}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 font-display">Trip Parameters</h2>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Destination (optional — AI can recommend)
            </label>
            <select
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-700"
            >
              <option value="">Let Destination Agent recommend best fit</option>
              {destinations.map((d) => (
                <option key={d.slug} value={d.name}>
                  {d.name} ({d.state} · {d.category})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Origin City</label>
              <select
                value={originCity}
                onChange={(e) => setOriginCity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-700"
              >
                <option value="Bengaluru">Bengaluru</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Delhi">Delhi</option>
                <option value="Chennai">Chennai</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Kolkata">Kolkata</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Budget (₹ INR)
              </label>
              <input
                type="number"
                min={2000}
                max={500000}
                step={500}
                value={budgetLimit}
                onChange={(e) => setBudgetLimit(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Duration (Days)</label>
              <input
                type="number"
                min={1}
                max={14}
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Travelers</label>
              <input
                type="number"
                min={1}
                max={12}
                value={travelers}
                onChange={(e) => setTravelers(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Stay Style</label>
              <select
                value={travelStyle}
                onChange={(e) => setTravelStyle(e.target.value as 'budget' | 'balanced' | 'comfort')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-700"
              >
                <option value="budget">Budget</option>
                <option value="balanced">Balanced</option>
                <option value="comfort">Comfort</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Transit Mode</label>
              <select
                value={transportMode}
                onChange={(e) => setTransportMode(e.target.value as 'train' | 'bus' | 'flight')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-700"
              >
                <option value="train">Train</option>
                <option value="bus">Bus</option>
                <option value="flight">Flight</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Interests (optional)
            </label>
            <input
              type="text"
              value={preferences}
              onChange={(e) => setPreferences(e.target.value)}
              placeholder="e.g., nature, adventure, local food, heritage"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-60 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? 'Orchestrating 6 AI Agents…' : 'Generate Multi-Agent Trip Plan'}</span>
          </button>
        </form>

        {/* Orchestrated Output */}
        <div className="lg:col-span-8 space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          {!planResult && !loading && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <h3 className="text-base font-semibold text-slate-900 font-display">
                Ready to build your coordinated trip blueprint
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Configure your budget, duration, and travel preferences on the left. The AI
                Orchestrator will coordinate Destination, Budget, Itinerary, Research, and Support
                agents and wait for your approval before saving.
              </p>
            </div>
          )}

          {loading && (
            <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-4">
              <div className="h-5 w-48 bg-slate-100 rounded animate-pulse" />
              <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
              <div className="h-4 w-3/4 bg-slate-100 rounded animate-pulse" />
              <div className="grid grid-cols-4 gap-3 pt-4">
                <div className="h-14 bg-slate-100 rounded animate-pulse" />
                <div className="h-14 bg-slate-100 rounded animate-pulse" />
                <div className="h-14 bg-slate-100 rounded animate-pulse" />
                <div className="h-14 bg-slate-100 rounded animate-pulse" />
              </div>
            </div>
          )}

          {planResult && resp && !loading && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              {planResult.fallbackUsed && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  Fallback mode active: TripWise computed this plan using MongoDB destination
                  records and deterministic backend calculators.
                </div>
              )}

              <div>
                <AgentIndicator
                  handledBy={planResult.handledBy}
                  agentsInvolved={planResult.agentsInvolved}
                  fallbackUsed={planResult.fallbackUsed}
                />
                <div className="flex flex-wrap items-start justify-between gap-4 mt-2">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 font-display">
                      {resp.duration}-Day {resp.destination} Blueprint
                    </h2>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">{resp.message}</p>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleApproveAndSave}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors shrink-0 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {saving ? 'Saving…' : user ? 'Confirm & Save Trip' : 'Sign in to Save'}
                    </span>
                  </button>
                </div>
              </div>

              {resp.budgetBreakdown && (
                <BudgetOptimizationCard
                  budget={resp.budgetBreakdown}
                  budgetLimit={resp.budgetLimit}
                />
              )}

              {resp.itinerary && resp.itinerary.length > 0 && (
                <ItineraryPreview days={resp.itinerary} />
              )}

              {resp.research && (
                <div className="pt-4 border-t border-slate-200 space-y-2 text-xs text-slate-700">
                  <h4 className="font-semibold text-slate-900">Destination Research & Precautions</h4>
                  <p>
                    <span className="font-medium text-slate-900">Best time to visit:</span>{' '}
                    {resp.research.bestTimeToVisit} ·{' '}
                    <span className="font-medium text-slate-900">Avoid:</span>{' '}
                    {resp.research.avoidMonths}
                  </p>
                  <p>{resp.research.culturalInfo}</p>
                  <p>
                    <span className="font-medium text-slate-900">Transit tip:</span>{' '}
                    {resp.research.transportGuidance}
                  </p>
                  {resp.research.weather && (
                    <p className="text-slate-500">
                      {resp.research.weather.summary} ({resp.research.weather.disclaimer})
                    </p>
                  )}
                </div>
              )}

              {resp.packingChecklist && resp.packingChecklist.length > 0 && (
                <PackingChecklist items={resp.packingChecklist} />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
