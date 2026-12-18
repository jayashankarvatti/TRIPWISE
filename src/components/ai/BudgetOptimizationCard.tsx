import React from 'react';
import { BudgetBreakdownData, CostSavingAlternative } from '../../types/tripwise';

interface BudgetOptimizationCardProps {
  budget: BudgetBreakdownData;
  budgetLimit?: number;
  onSelectAlternative?: (alt: CostSavingAlternative) => void;
}

export function BudgetOptimizationCard({
  budget,
  budgetLimit,
  onSelectAlternative,
}: BudgetOptimizationCardProps) {
  const overBy = budget.overBudgetBy ?? 0;

  return (
    <div className="mt-3 pt-3 border-t border-slate-200 space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h4 className="text-xs font-semibold text-slate-900">Deterministic Cost Breakdown</h4>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {budget.withinBudget === false
              ? `Exceeds target by ₹${overBy.toLocaleString('en-IN')}`
              : budgetLimit
                ? `Within ₹${budgetLimit.toLocaleString('en-IN')} budget`
                : 'Verified TripWise calculation'}
          </p>
        </div>
        <span className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
          ₹{budget.total.toLocaleString('en-IN')}
        </span>
      </div>

      <div className="space-y-1.5 text-xs">
        {[
          { label: 'Intercity & Local Transport', val: budget.transport },
          { label: 'Accommodation', val: budget.accommodation },
          { label: 'Food & Dining', val: budget.food },
          { label: 'Sightseeing & Activities', val: budget.sightseeing },
          { label: 'Buffer / Miscellaneous', val: budget.miscellaneous },
        ].map((row) => (
          <div key={row.label} className="flex items-center justify-between text-slate-700">
            <span>{row.label}</span>
            <span className="font-mono tabular-nums font-medium">
              ₹{row.val.toLocaleString('en-IN')}
            </span>
          </div>
        ))}
      </div>

      {budget.alternatives && budget.alternatives.length > 0 && (
        <div className="pt-2 border-t border-slate-100 space-y-2">
          <div className="text-[11px] font-medium text-slate-600">
            Cost-Saving Alternatives (Click to apply or review)
          </div>
          <div className="divide-y divide-slate-100">
            {budget.alternatives.slice(0, 3).map((alt) => (
              <div key={alt.id} className="py-2 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-900">{alt.title}</div>
                  <div className="text-[11px] text-slate-500">{alt.tradeoffNote}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono font-semibold text-emerald-700 tabular-nums">
                    -₹{alt.estimatedSavings.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] font-mono text-slate-600 tabular-nums">
                    New: ₹{alt.recalculatedTotal.toLocaleString('en-IN')}
                  </div>
                  {onSelectAlternative && (
                    <button
                      type="button"
                      onClick={() => onSelectAlternative(alt)}
                      className="mt-1 text-[11px] font-medium text-sky-700 hover:underline cursor-pointer"
                    >
                      Apply
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
