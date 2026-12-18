import React from 'react';

export function TypingIndicator() {
  return (
    <div className="flex items-start gap-2.5 py-2" aria-live="polite" aria-label="AI agents coordinating">
      <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-600 flex items-center gap-2">
        <span>Coordinating TripWise agents</span>
        <span className="inline-flex gap-1" aria-hidden="true">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.2s]" />
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.1s]" />
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
        </span>
      </div>
    </div>
  );
}
