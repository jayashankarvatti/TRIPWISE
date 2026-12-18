import React, { useState } from 'react';
import { CheckSquare, Square } from 'lucide-react';
import { PackingItem } from '../../types/tripwise';

interface PackingChecklistProps {
  items: PackingItem[];
  onToggleItem?: (index: number) => void;
}

export function PackingChecklist({ items, onToggleItem }: PackingChecklistProps) {
  const [localChecked, setLocalChecked] = useState<Record<number, boolean>>({});

  if (!items || items.length === 0) return null;

  const grouped = items.reduce<Record<string, Array<{ item: PackingItem; idx: number }>>>(
    (acc, item, idx) => {
      const cat = item.category || 'Essentials';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push({ item, idx });
      return acc;
    },
    {}
  );

  const handleToggle = (idx: number) => {
    if (onToggleItem) {
      onToggleItem(idx);
    } else {
      setLocalChecked((prev) => ({ ...prev, [idx]: !prev[idx] }));
    }
  };

  return (
    <div className="mt-3 pt-3 border-t border-slate-200 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold text-slate-900">
          Tailored Packing Checklist ({items.length} items)
        </h4>
      </div>

      <div className="space-y-2.5">
        {Object.entries(grouped).map(([category, groupItems]) => (
          <div key={category}>
            <div className="text-[11px] font-medium text-slate-500 mb-1">{category}</div>
            <ul className="space-y-1">
              {groupItems.map(({ item, idx }) => {
                const isChecked = onToggleItem ? item.packed : Boolean(localChecked[idx] ?? item.packed);
                return (
                  <li key={`${category}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => handleToggle(idx)}
                      className="w-full flex items-start gap-2 text-left text-xs py-1 hover:bg-slate-50 rounded px-1 transition-colors cursor-pointer"
                    >
                      {isChecked ? (
                        <CheckSquare className="w-3.5 h-3.5 text-sky-700 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <span className={isChecked ? 'line-through text-slate-400' : 'text-slate-800'}>
                        {item.item}
                        {item.essential && !isChecked && (
                          <span className="text-[11px] text-slate-500 ml-1.5">· Essential</span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
