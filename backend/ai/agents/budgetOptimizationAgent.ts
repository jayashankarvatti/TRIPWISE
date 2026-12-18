import {
  BUDGET_OPTIMIZATION_SYSTEM_PROMPT,
  buildBudgetOptimizationPrompt,
} from '../prompts/budgetPrompt.js';
import { generateTextWithProvider } from '../providers/providerFactory.js';
import {
  BudgetCalculationResult,
  calculateDeterministicBudget,
  TransportMode,
  TravelStyle,
} from '../tools/budgetCalculatorTool.js';
import { findDestinationByNameOrSlug } from '../tools/destinationSearchTool.js';
import { AgentResult } from './travelAssistantAgent.js';

export const BUDGET_AGENT_NAME = 'Budget Optimization Agent';

export interface BudgetOptimizationOutput {
  calculation: BudgetCalculationResult;
  explanation: string;
}

export async function runBudgetOptimizationAgent(params: {
  userQuery: string;
  destinationNameOrSlug: string;
  durationDays?: number;
  travelers?: number;
  originCity?: string;
  travelStyle?: TravelStyle;
  transportMode?: TransportMode;
  budgetLimit?: number;
}): Promise<AgentResult<BudgetOptimizationOutput>> {
  const startedAt = Date.now();

  const destination =
    (await findDestinationByNameOrSlug(params.destinationNameOrSlug)) ||
    (await findDestinationByNameOrSlug('goa'));

  if (!destination) {
    throw new Error('No destination records available for budget calculation.');
  }

  // Deterministic backend financial calculation (LLM never invents numbers)
  const calculation = calculateDeterministicBudget({
    destination,
    durationDays: params.durationDays || 3,
    travelers: params.travelers || 2,
    originCity: params.originCity || 'Bengaluru',
    travelStyle: params.travelStyle || 'balanced',
    transportMode: params.transportMode || 'train',
    budgetLimit: params.budgetLimit,
  });

  const topAlt = calculation.alternatives[0];
  const deterministicExplanation = calculation.withinBudget
    ? `Estimated ${calculation.durationDays}-day ${calculation.destinationName} trip cost is ₹${calculation.expenses.total.toLocaleString('en-IN')} (₹${calculation.perPersonTotal.toLocaleString('en-IN')}/person), which fits within your ₹${calculation.budgetLimit.toLocaleString('en-IN')} budget. The largest expense driver is ${calculation.highestCostDriver}.`
    : `Estimated ${calculation.durationDays}-day ${calculation.destinationName} trip cost is ₹${calculation.expenses.total.toLocaleString('en-IN')}, exceeding your ₹${calculation.budgetLimit.toLocaleString('en-IN')} budget by ₹${calculation.overBudgetBy.toLocaleString('en-IN')}. ${topAlt ? `Applying "${topAlt.title}" saves ₹${topAlt.estimatedSavings.toLocaleString('en-IN')} for a recalculated total of ₹${topAlt.recalculatedTotal.toLocaleString('en-IN')}.` : ''}`;

  try {
    const aiRes = await generateTextWithProvider({
      systemInstruction: BUDGET_OPTIMIZATION_SYSTEM_PROMPT,
      prompt: buildBudgetOptimizationPrompt({
        userQuery: params.userQuery,
        calculationResult: calculation,
      }),
      timeoutMs: 14000,
    });

    return {
      agentName: BUDGET_AGENT_NAME,
      data: { calculation, explanation: aiRes.text },
      summary: `Calculated ₹${calculation.expenses.total} total (${calculation.withinBudget ? 'within budget' : `over by ₹${calculation.overBudgetBy}`}).`,
      fallbackUsed: false,
      executionDuration: Date.now() - startedAt,
    };
  } catch (err) {
    return {
      agentName: BUDGET_AGENT_NAME,
      data: { calculation, explanation: deterministicExplanation },
      summary: `Deterministic calculator computed ₹${calculation.expenses.total} total.`,
      fallbackUsed: true,
      fallbackReason: err instanceof Error ? err.message : 'AI provider unavailable',
      executionDuration: Date.now() - startedAt,
    };
  }
}
