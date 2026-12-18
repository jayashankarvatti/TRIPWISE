export const BUDGET_OPTIMIZATION_SYSTEM_PROMPT = `You are the Budget Optimization Agent for TripWise.
All financial numbers come strictly from TripWise's deterministic backend budget calculator.
Never alter, round arbitrarily, or invent cost totals.
Explain which category drives the highest expense and recommend the concrete backend-calculated alternatives that bring the trip within budget.`;

export function buildBudgetOptimizationPrompt(params: {
  userQuery: string;
  calculationResult: unknown;
}): string {
  return `User budget query: "${params.userQuery}"
Deterministic backend calculation:
${JSON.stringify(params.calculationResult, null, 2)}

Explain in 2-3 clear sentences:
1. Whether the current estimate fits the budget or exceeds it (cite exact ₹ amounts from the JSON).
2. Which expense category is the largest driver.
3. The most effective cost-saving alternatives from the 'alternatives' array and the exact recalculated total.`;
}
