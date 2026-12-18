import React from 'react';

interface AgentIndicatorProps {
  handledBy: string;
  agentsInvolved?: string[];
  fallbackUsed?: boolean;
}

export function AgentIndicator({ handledBy, agentsInvolved, fallbackUsed }: AgentIndicatorProps) {
  const otherAgents =
    agentsInvolved && agentsInvolved.length > 1
      ? agentsInvolved.filter((a) => a !== handledBy)
      : [];

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 mb-1.5">
      <span className="font-medium text-slate-700">Handled by: {handledBy}</span>
      {otherAgents.length > 0 && (
        <>
          <span aria-hidden="true">·</span>
          <span>Coordinated: {otherAgents.join(', ')}</span>
        </>
      )}
      {fallbackUsed && (
        <>
          <span aria-hidden="true">·</span>
          <span className="text-amber-700 font-medium">Deterministic Fallback</span>
        </>
      )}
    </div>
  );
}
