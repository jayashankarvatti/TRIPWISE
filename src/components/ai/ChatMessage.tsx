import React from 'react';
import { ChatMessageItem, PageRoute } from '../../types/tripwise';
import { AgentIndicator } from './AgentIndicator';
import { BudgetOptimizationCard } from './BudgetOptimizationCard';
import { ItineraryPreview } from './ItineraryPreview';
import { PackingChecklist } from './PackingChecklist';
import { SuggestedQuestions } from './SuggestedQuestions';
import { TripPlanCard } from './TripPlanCard';

interface ChatMessageProps {
  message: ChatMessageItem;
  onQuickPrompt: (prompt: string) => void;
  onNavigate: (page: PageRoute) => void;
  isBusy?: boolean;
}

export function ChatMessage({ message, onQuickPrompt, onNavigate, isBusy }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const data = message.structuredData;

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] bg-sky-700 text-white rounded-2xl rounded-br-sm px-4 py-2.5 text-sm leading-relaxed">
          {message.content}
        </div>
      </div>
    );
  }

  const destLabel = data?.destination || 'Goa';

  return (
    <div className="flex justify-start">
      <div className="w-full max-w-[94%] bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3 text-sm text-slate-800">
        <AgentIndicator
          handledBy={message.agentName}
          agentsInvolved={message.agentsInvolved}
          fallbackUsed={message.fallbackUsed}
        />

        <p className="leading-relaxed whitespace-pre-line">{message.content}</p>

        {/* Destination Recommendations */}
        {data?.recommendations && data.recommendations.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
            <div className="text-xs font-semibold text-slate-900">
              Ranked Destinations from TripWise Catalog
            </div>
            <div className="divide-y divide-slate-100">
              {data.recommendations.slice(0, 4).map((rec) => (
                <div key={rec.slug} className="py-2 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900">
                      {rec.name}, {rec.state}
                      <span className="font-normal text-slate-500">
                        {' '}
                        · {rec.category} · {rec.bestTimeToVisit}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">{rec.suitabilitySummary}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono font-semibold text-sky-700 tabular-nums">
                      {rec.recommendationScore}/100
                    </div>
                    <div className="text-[11px] font-mono text-slate-700 tabular-nums">
                      ₹{rec.estimatedCost.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Full Trip Plan Card */}
        {data?.proposedTripDraft && data.destination && (
          <TripPlanCard
            destination={data.destination}
            duration={data.duration || 3}
            travelers={data.travelers || 2}
            estimatedBudget={data.estimatedBudget}
            budgetLimit={data.budgetLimit}
            budgetBreakdown={data.budgetBreakdown}
            proposedTripDraft={data.proposedTripDraft}
            onNavigateToTrips={() => onNavigate('trips')}
          />
        )}

        {/* Standalone Budget Optimization Card */}
        {!data?.proposedTripDraft && data?.budgetBreakdown && (
          <BudgetOptimizationCard
            budget={data.budgetBreakdown}
            budgetLimit={data.budgetLimit}
            onSelectAlternative={(alt) =>
              onQuickPrompt(`Apply "${alt.title}" to my ${destLabel} budget plan`)
            }
          />
        )}

        {/* Day-wise Itinerary Preview */}
        {data?.itinerary && data.itinerary.length > 0 && (
          <ItineraryPreview
            days={data.itinerary}
            proposedModification={data.proposedModification}
          />
        )}

        {/* Travel Research Highlights */}
        {data?.research && !data?.proposedTripDraft && (
          <div className="mt-3 pt-3 border-t border-slate-200 space-y-2 text-xs">
            <div className="font-semibold text-slate-900">
              {data.research.destinationName} Field Notes
            </div>
            <div className="text-slate-600">
              <span className="font-medium text-slate-800">Best time:</span>{' '}
              {data.research.bestTimeToVisit} ·{' '}
              <span className="font-medium text-slate-800">Avoid:</span>{' '}
              {data.research.avoidMonths}
            </div>
            {data.research.weather && (
              <div className="text-slate-600">
                <span className="font-medium text-slate-800">Weather reference:</span>{' '}
                {data.research.weather.summary}{' '}
                <span className="text-[11px] text-slate-500">
                  ({data.research.weather.disclaimer})
                </span>
              </div>
            )}
            <div className="text-slate-600">
              <span className="font-medium text-slate-800">Local transport:</span>{' '}
              {data.research.transportGuidance}
            </div>
          </div>
        )}

        {/* Packing Checklist */}
        {data?.packingChecklist && data.packingChecklist.length > 0 && (
          <PackingChecklist items={data.packingChecklist} />
        )}

        {/* Contextual Action Strip */}
        {message.id !== 'welcome-msg' && (
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onNavigate('explore')}
              className="text-[11px] font-medium text-slate-700 hover:text-sky-700 bg-slate-100 hover:bg-sky-50 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
            >
              View Recommendations
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                onQuickPrompt(`Calculate and optimize budget for ${destLabel} under ₹15,000`)
              }
              className="text-[11px] font-medium text-slate-700 hover:text-sky-700 bg-slate-100 hover:bg-sky-50 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
            >
              Calculate Budget
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onQuickPrompt(`Create a 3-day itinerary for ${destLabel}`)}
              className="text-[11px] font-medium text-slate-700 hover:text-sky-700 bg-slate-100 hover:bg-sky-50 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
            >
              Generate Itinerary
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                onQuickPrompt(`Replace Day 2 sightseeing in ${destLabel} with adventure activities`)
              }
              className="text-[11px] font-medium text-slate-700 hover:text-sky-700 bg-slate-100 hover:bg-sky-50 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
            >
              Modify Itinerary
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                onQuickPrompt(`What should I pack for ${destLabel} for 4 days?`)
              }
              className="text-[11px] font-medium text-slate-700 hover:text-sky-700 bg-slate-100 hover:bg-sky-50 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
            >
              Create Packing List
            </button>
          </div>
        )}

        {/* Follow-up suggestions */}
        {data?.suggestions && data.suggestions.length > 0 && (
          <SuggestedQuestions
            questions={data.suggestions}
            onSelect={onQuickPrompt}
            disabled={isBusy}
          />
        )}
      </div>
    </div>
  );
}
