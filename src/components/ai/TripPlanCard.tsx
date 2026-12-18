import React, { useState } from 'react';
import { Check, BookmarkCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAIAssistant } from '../../context/AIAssistantContext';
import { BudgetBreakdownData } from '../../types/tripwise';

interface TripPlanCardProps {
  destination: string;
  duration: number;
  travelers?: number;
  estimatedBudget?: number;
  budgetLimit?: number;
  budgetBreakdown?: BudgetBreakdownData;
  proposedTripDraft?: Record<string, unknown>;
  onNavigateToTrips?: () => void;
}

export function TripPlanCard({
  destination,
  duration,
  travelers = 2,
  estimatedBudget,
  budgetLimit,
  budgetBreakdown,
  proposedTripDraft,
  onNavigateToTrips,
}: TripPlanCardProps) {
  const { user, setAuthModalOpen, authFetch } = useAuth();
  const { onTripSavedCallback } = useAIAssistant();
  const [saving, setSaving] = useState(false);
  const [savedTripId, setSavedTripId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const totalCost = budgetBreakdown?.total ?? estimatedBudget ?? 0;

  const handleConfirmSave = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!proposedTripDraft) return;
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch('/api/trips', {
        method: 'POST',
        body: JSON.stringify({
          ...proposedTripDraft,
          confirmedByUser: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Could not save trip.');
      }
      setSavedTripId(data.trip._id);
      if (onTripSavedCallback) onTripSavedCallback();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-3 pt-3 border-t border-slate-200 space-y-2.5">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 font-display">
            {duration}-Day {destination} Plan
          </h4>
          <p className="text-xs text-slate-500 tabular-nums">
            {travelers} traveler{travelers > 1 ? 's' : ''}
            {budgetLimit ? ` · Target ₹${budgetLimit.toLocaleString('en-IN')}` : ''}
          </p>
        </div>
        <div className="text-right">
          <div className="text-sm font-semibold text-slate-900 font-mono tabular-nums">
            ₹{totalCost.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500">Estimated total</div>
        </div>
      </div>

      {budgetBreakdown && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 py-2 border-y border-slate-100 text-xs">
          <div>
            <div className="text-slate-500">Transport</div>
            <div className="font-mono tabular-nums font-medium text-slate-900">
              ₹{budgetBreakdown.transport.toLocaleString('en-IN')}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Stay</div>
            <div className="font-mono tabular-nums font-medium text-slate-900">
              ₹{budgetBreakdown.accommodation.toLocaleString('en-IN')}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Food</div>
            <div className="font-mono tabular-nums font-medium text-slate-900">
              ₹{budgetBreakdown.food.toLocaleString('en-IN')}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Sightseeing</div>
            <div className="font-mono tabular-nums font-medium text-slate-900">
              ₹{budgetBreakdown.sightseeing.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      )}

      {error && <p className="text-xs text-red-700">{error}</p>}

      {proposedTripDraft && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {savedTripId ? (
            <div className="flex items-center gap-2 text-xs text-emerald-700 font-medium">
              <BookmarkCheck className="w-4 h-4" />
              <span>Confirmed & saved to My Trips</span>
              {onNavigateToTrips && (
                <button
                  type="button"
                  onClick={onNavigateToTrips}
                  className="underline text-sky-700 ml-1 cursor-pointer"
                >
                  Open My Trips
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleConfirmSave}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving…' : user ? 'Confirm & Save Trip' : 'Sign in to Save Trip'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
