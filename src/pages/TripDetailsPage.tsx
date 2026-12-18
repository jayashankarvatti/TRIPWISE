import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAIAssistant } from '../context/AIAssistantContext';
import {
  BudgetBreakdownData,
  CostSavingAlternative,
  ItineraryDay,
  PackingItem,
  TripRecord,
} from '../types/tripwise';
import { BudgetOptimizationCard } from '../components/ai/BudgetOptimizationCard';
import { ItineraryPreview } from '../components/ai/ItineraryPreview';
import { PackingChecklist } from '../components/ai/PackingChecklist';
import { AgentIndicator } from '../components/ai/AgentIndicator';

interface TripDetailsPageProps {
  tripId: string;
  onBack: () => void;
}

export function TripDetailsPage({ tripId, onBack }: TripDetailsPageProps) {
  const { authFetch } = useAuth();
  const { openWithPrompt, setPageContext } = useAIAssistant();

  const [trip, setTrip] = useState<TripRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'itinerary' | 'budget' | 'packing' | 'research'>(
    'itinerary'
  );

  // Budget optimization state
  const [budgetBusy, setBudgetBusy] = useState(false);
  const [budgetExplanation, setBudgetExplanation] = useState<string | null>(null);
  const [optimizedBudget, setOptimizedBudget] = useState<BudgetBreakdownData | null>(null);
  const [pendingBudgetChange, setPendingBudgetChange] = useState<{
    alt: CostSavingAlternative;
    nextStyle?: 'budget' | 'balanced' | 'comfort';
    nextMode?: 'train' | 'bus' | 'flight';
  } | null>(null);

  // Itinerary modification state
  const [modDay, setModDay] = useState(2);
  const [modRequest, setModRequest] = useState('Replace Day 2 sightseeing with adventure activities');
  const [modBusy, setModBusy] = useState(false);
  const [modSummary, setModSummary] = useState<string | null>(null);
  const [proposedItinerary, setProposedItinerary] = useState<ItineraryDay[] | null>(null);
  const [proposedDelta, setProposedDelta] = useState<number>(0);

  // Packing & research state
  const [packBusy, setPackBusy] = useState(false);
  const [researchBusy, setResearchBusy] = useState(false);
  const [researchDetail, setResearchDetail] = useState<string | null>(null);
  const [savingMsg, setSavingMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    authFetch(`/api/trips/${tripId}`)
      .then((r) => r.json())
      .then((data) => {
        if (!mounted) return;
        if (!data.success) {
          setError(data.error || 'Could not load trip details.');
        } else {
          setTrip(data.trip);
          setPageContext({
            page: 'trip-details',
            destination: data.trip.destinationName,
            tripId: data.trip._id,
            budgetLimit: data.trip.budgetLimit,
            durationDays: data.trip.durationDays,
          });
        }
      })
      .catch(() => {
        if (mounted) setError('Failed to fetch trip.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [authFetch, setPageContext, tripId]);

  const handleRunBudgetOptimizer = async () => {
    if (!trip) return;
    setBudgetBusy(true);
    try {
      const res = await authFetch('/api/ai/optimize-budget', {
        method: 'POST',
        body: JSON.stringify({
          destination: trip.destinationName,
          durationDays: trip.durationDays,
          travelers: trip.travelers,
          originCity: trip.originCity,
          travelStyle: trip.travelStyle,
          transportMode: trip.transportMode,
          budgetLimit: trip.budgetLimit,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const calc = data.response.calculation;
        setBudgetExplanation(data.response.message);
        setOptimizedBudget({
          ...calc.expenses,
          perPersonTotal: calc.perPersonTotal,
          withinBudget: calc.withinBudget,
          overBudgetBy: calc.overBudgetBy,
          alternatives: calc.alternatives,
        });
      }
    } finally {
      setBudgetBusy(false);
    }
  };

  const handleConfirmBudgetSave = async () => {
    if (!trip || !pendingBudgetChange) return;
    const alt = pendingBudgetChange.alt;
    const nextTotal = alt.recalculatedTotal;
    const ratio = nextTotal / Math.max(trip.expenses.total, 1);
    const updatedExpenses = {
      transport: Math.round(trip.expenses.transport * ratio),
      accommodation: Math.round(trip.expenses.accommodation * ratio),
      food: Math.round(trip.expenses.food * ratio),
      sightseeing: Math.round(trip.expenses.sightseeing * ratio),
      miscellaneous: Math.round(trip.expenses.miscellaneous * ratio),
      total: nextTotal,
    };

    const res = await authFetch(`/api/trips/${trip._id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        expenses: updatedExpenses,
        travelStyle: pendingBudgetChange.nextStyle || trip.travelStyle,
        transportMode: pendingBudgetChange.nextMode || trip.transportMode,
        confirmedByUser: true,
      }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setTrip(data.trip);
      setPendingBudgetChange(null);
      setSavingMsg('Updated trip expenses after your confirmation.');
    }
  };

  const handleProposeItineraryMod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trip) return;
    setModBusy(true);
    setSavingMsg(null);
    try {
      const res = await authFetch('/api/ai/generate-itinerary', {
        method: 'POST',
        body: JSON.stringify({
          destination: trip.destinationName,
          durationDays: trip.durationDays,
          travelers: trip.travelers,
          budgetTier: trip.travelStyle,
          tripId: trip._id,
          targetDay: modDay,
          modificationRequest: modRequest,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setModSummary(data.response.message);
        setProposedItinerary(data.response.itinerary);
        setProposedDelta(data.response.costDelta || 0);
      }
    } finally {
      setModBusy(false);
    }
  };

  const handleConfirmItinerarySave = async () => {
    if (!trip || !proposedItinerary) return;
    const res = await authFetch(`/api/trips/${trip._id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        itinerary: proposedItinerary,
        confirmedByUser: true,
      }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setTrip(data.trip);
      setProposedItinerary(null);
      setModSummary(null);
      setSavingMsg(`Confirmed and saved changes to Day ${modDay}.`);
    }
  };

  const handleTogglePackingItem = async (idx: number) => {
    if (!trip) return;
    const nextList: PackingItem[] = trip.packingList.map((item, i) =>
      i === idx ? { ...item, packed: !item.packed } : item
    );
    setTrip({ ...trip, packingList: nextList });
    await authFetch(`/api/trips/${trip._id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        packingList: nextList,
        confirmedByUser: true,
      }),
    });
  };

  const handleRegeneratePacking = async () => {
    if (!trip) return;
    setPackBusy(true);
    try {
      const res = await authFetch('/api/ai/packing-list', {
        method: 'POST',
        body: JSON.stringify({
          destination: trip.destinationName,
          durationDays: trip.durationDays,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const nextList = data.response.packingChecklist;
        const saveRes = await authFetch(`/api/trips/${trip._id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            packingList: nextList,
            confirmedByUser: true,
          }),
        });
        const saved = await saveRes.json();
        if (saveRes.ok && saved.success) {
          setTrip(saved.trip);
          setSavingMsg('Generated fresh packing checklist via Travel Support Agent.');
        }
      }
    } finally {
      setPackBusy(false);
    }
  };

  const handleRefreshResearch = async () => {
    if (!trip) return;
    setResearchBusy(true);
    try {
      const res = await authFetch('/api/ai/research-destination', {
        method: 'POST',
        body: JSON.stringify({
          destination: trip.destinationName,
          query: `Provide travel guidance, cultural highlights, and precautions for ${trip.destinationName}`,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setResearchDetail(data.response.message);
      }
    } finally {
      setResearchBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-8 w-64 bg-slate-100 rounded animate-pulse mb-4" />
        <div className="h-48 bg-slate-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm text-sky-700 hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to My Trips
        </button>
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error || 'Trip not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to My Trips
          </button>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">
            {trip.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            {trip.destinationName} · From {trip.originCity} · {trip.durationDays} days ·{' '}
            {trip.travelers} traveler{trip.travelers > 1 ? 's' : ''} · Budget ₹
            {trip.budgetLimit.toLocaleString('en-IN')}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            openWithPrompt(`Help me review and improve my ${trip.durationDays}-day ${trip.destinationName} trip`)
          }
          className="px-4 py-2 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
        >
          Ask AI Assistant about this trip
        </button>
      </div>

      {savingMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {savingMsg}
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {(
          [
            { id: 'itinerary', label: 'Day-Wise Itinerary' },
            { id: 'budget', label: 'Budget & Optimizer' },
            { id: 'packing', label: 'Packing Checklist' },
            { id: 'research', label: 'Destination Research' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Itinerary + Conversational Modification */}
      {activeTab === 'itinerary' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
            <ItineraryPreview days={proposedItinerary || trip.itinerary} />
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 font-display">
              Modify Itinerary with AI
            </h3>
            <p className="text-xs text-slate-600">
              Propose changes to any day using the Itinerary Planning Agent. Saved trips only update
              after you confirm.
            </p>
            <form onSubmit={handleProposeItineraryMod} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Target Day</label>
                <select
                  value={modDay}
                  onChange={(e) => setModDay(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {trip.itinerary.map((d) => (
                    <option key={d.day} value={d.day}>
                      Day {d.day}: {d.theme}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Requested Change
                </label>
                <textarea
                  rows={3}
                  value={modRequest}
                  onChange={(e) => setModRequest(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={modBusy}
                className="w-full py-2 px-4 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                {modBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Propose Day {modDay} Update</span>
              </button>
            </form>

            {proposedItinerary && modSummary && (
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <AgentIndicator handledBy="Itinerary Planning Agent" />
                <p className="text-xs text-slate-700">{modSummary}</p>
                <p className="text-xs font-mono text-slate-600 tabular-nums">
                  Activity cost delta: {proposedDelta >= 0 ? '+' : ''}₹
                  {proposedDelta.toLocaleString('en-IN')}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmItinerarySave}
                    className="flex-1 py-2 px-3 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Confirm & Save</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProposedItinerary(null);
                      setModSummary(null);
                    }}
                    className="px-3 py-2 text-xs text-slate-600 bg-slate-100 rounded-lg cursor-pointer"
                  >
                    Discard
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Budget & Optimizer */}
      {activeTab === 'budget' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 font-display">
                Trip Expense Analysis
              </h3>
              <p className="text-xs text-slate-600">
                Compare current expenses against your ₹{trip.budgetLimit.toLocaleString('en-IN')}{' '}
                limit or run the Budget Optimization Agent.
              </p>
            </div>
            <button
              type="button"
              disabled={budgetBusy}
              onClick={handleRunBudgetOptimizer}
              className="px-4 py-2 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              {budgetBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Optimize Budget with AI</span>
            </button>
          </div>

          {budgetExplanation && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <AgentIndicator handledBy="Budget Optimization Agent" />
              <p className="text-sm text-slate-700">{budgetExplanation}</p>
            </div>
          )}

          <BudgetOptimizationCard
            budget={
              optimizedBudget || {
                ...trip.expenses,
                withinBudget: trip.expenses.total <= trip.budgetLimit,
                overBudgetBy: Math.max(0, trip.expenses.total - trip.budgetLimit),
              }
            }
            budgetLimit={trip.budgetLimit}
            onSelectAlternative={(alt) =>
              setPendingBudgetChange({
                alt,
                nextStyle: alt.category === 'accommodation' ? 'budget' : trip.travelStyle === 'comfort' ? 'comfort' : 'balanced',
                nextMode: alt.category === 'transport' ? 'train' : trip.transportMode,
              })
            }
          />

          {pendingBudgetChange && (
            <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-800">
                <span className="font-semibold">Confirm budget change:</span> Apply “
                {pendingBudgetChange.alt.title}” to update saved total to{' '}
                <span className="font-mono font-semibold">
                  ₹{pendingBudgetChange.alt.recalculatedTotal.toLocaleString('en-IN')}
                </span>
                ?
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleConfirmBudgetSave}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-sky-700 rounded-lg cursor-pointer"
                >
                  Confirm & Update Trip
                </button>
                <button
                  type="button"
                  onClick={() => setPendingBudgetChange(null)}
                  className="px-3 py-1.5 text-xs text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Packing Checklist */}
      {activeTab === 'packing' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 font-display">
                Pre-Departure Packing Checklist
              </h3>
              <p className="text-xs text-slate-600">
                Click items to mark them packed in MongoDB, or regenerate via Travel Support Agent.
              </p>
            </div>
            <button
              type="button"
              disabled={packBusy}
              onClick={handleRegeneratePacking}
              className="px-3.5 py-2 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              {packBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Refresh with Travel Support Agent</span>
            </button>
          </div>
          <PackingChecklist items={trip.packingList} onToggleItem={handleTogglePackingItem} />
        </div>
      )}

      {/* Tab 4: Destination Research */}
      {activeTab === 'research' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-slate-900 font-display">
              {trip.destinationName} Field Guidance
            </h3>
            <button
              type="button"
              disabled={researchBusy}
              onClick={handleRefreshResearch}
              className="px-3.5 py-2 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              {researchBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Query Travel Research Agent</span>
            </button>
          </div>

          {researchDetail && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <AgentIndicator handledBy="Travel Research Agent" />
              <p className="text-sm text-slate-700 leading-relaxed">{researchDetail}</p>
            </div>
          )}

          {trip.researchSummary && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-700 pt-2">
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-medium text-slate-500">Best Time to Visit</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {trip.researchSummary.bestTimeToVisit}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">Cultural Context</div>
                  <p className="mt-0.5 leading-relaxed">{trip.researchSummary.culturalNote}</p>
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-medium text-slate-500">Transport Guidance</div>
                  <p className="mt-0.5 leading-relaxed">{trip.researchSummary.transportGuidance}</p>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">Precautions</div>
                  <ul className="list-disc pl-4 mt-1 space-y-1">
                    {(trip.researchSummary.precautions || []).map((p, idx) => (
                      <li key={idx}>{p}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
