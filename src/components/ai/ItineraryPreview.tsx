import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAIAssistant } from '../../context/AIAssistantContext';
import { ItineraryDay } from '../../types/tripwise';

interface ItineraryPreviewProps {
  days: ItineraryDay[];
  proposedModification?: {
    tripId?: string;
    targetDay: number;
    costDelta: number;
    updatedItinerary: ItineraryDay[];
  };
}

export function ItineraryPreview({ days, proposedModification }: ItineraryPreviewProps) {
  const { authFetch, user, setAuthModalOpen } = useAuth();
  const { onTripSavedCallback } = useAIAssistant();
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!days || days.length === 0) return null;

  const handleConfirmModification = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!proposedModification?.tripId) return;
    setConfirming(true);
    setError(null);
    try {
      const res = await authFetch(`/api/trips/${proposedModification.tripId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          itinerary: proposedModification.updatedItinerary,
          confirmedByUser: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Could not update saved itinerary.');
      }
      setConfirmed(true);
      if (onTripSavedCallback) onTripSavedCallback();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="mt-3 pt-3 border-t border-slate-200 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold text-slate-900">
          Day-Wise Schedule ({days.length} Days)
        </h4>
        {proposedModification && (
          <span className="text-[11px] font-mono tabular-nums text-sky-700 font-medium">
            Day {proposedModification.targetDay} revised ({proposedModification.costDelta >= 0 ? '+' : ''}₹
            {proposedModification.costDelta.toLocaleString('en-IN')})
          </span>
        )}
      </div>

      <div className="divide-y divide-slate-100">
        {days.map((day) => (
          <div key={day.day} className="py-2.5 first:pt-0 last:pb-0">
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <div className="text-xs font-semibold text-slate-900">
                Day {day.day}: {day.theme}
              </div>
              <div className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
                ₹{day.estimatedDayCost.toLocaleString('en-IN')}
              </div>
            </div>
            <ul className="space-y-1 text-xs text-slate-700">
              {day.activities.map((act, idx) => (
                <li key={`${day.day}-${idx}`} className="flex items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono text-[11px] text-slate-500 mr-1.5">
                      {act.timeSlot}
                    </span>
                    <span className="font-medium text-slate-800">{act.title}</span>
                    <span className="text-slate-500"> · {act.zone}</span>
                  </div>
                  {act.estimatedCost > 0 && (
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                      ₹{act.estimatedCost.toLocaleString('en-IN')}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            {day.meals && (
              <p className="mt-1 text-[11px] text-slate-500">Meals: {day.meals}</p>
            )}
          </div>
        ))}
      </div>

      {error && <p className="text-xs text-red-700">{error}</p>}

      {proposedModification?.tripId && (
        <div className="pt-1">
          {confirmed ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
              <Check className="w-3.5 h-3.5" />
              Saved Day {proposedModification.targetDay} changes to your trip
            </span>
          ) : (
            <button
              type="button"
              disabled={confirming}
              onClick={handleConfirmModification}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{confirming ? 'Applying…' : 'Confirm & Apply Itinerary Change'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
