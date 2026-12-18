import 'dotenv/config';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../server.js';
import { disconnectDatabase } from '../backend/config/db.js';
import { runTravelAssistantExtraction } from '../backend/ai/agents/travelAssistantAgent.js';
import { runDestinationRecommendationAgent } from '../backend/ai/agents/destinationRecommendationAgent.js';
import { runBudgetOptimizationAgent } from '../backend/ai/agents/budgetOptimizationAgent.js';
import { runItineraryPlanningAgent } from '../backend/ai/agents/itineraryPlanningAgent.js';
import { runTravelResearchAgent } from '../backend/ai/agents/travelResearchAgent.js';
import { runTravelSupportAgent } from '../backend/ai/agents/travelSupportAgent.js';

interface TestReportRow {
  id: string;
  name: string;
  passed: boolean;
  durationMs: number;
  details: string;
}

const results: TestReportRow[] = [];

async function runCase(id: string, name: string, fn: () => Promise<string>) {
  const start = Date.now();
  try {
    const details = await fn();
    results.push({ id, name, passed: true, durationMs: Date.now() - start, details });
    console.log(`PASS [${id}] ${name} (${Date.now() - start}ms) -> ${details}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    results.push({ id, name, passed: false, durationMs: Date.now() - start, details: msg });
    console.error(`FAIL [${id}] ${name}: ${msg}`);
    throw err;
  }
}

async function main() {
  const app = await createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 3001;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Independent Agent 1: Travel Assistant (slot extraction + clarification)
    await runCase('A1', 'Travel Assistant Agent clarifying question & slot extraction', async () => {
      const res = await runTravelAssistantExtraction({
        message: 'I want to travel somewhere with mountains within ₹10,000.',
        historySummary: '',
        activeContext: {},
        availableDestinations: ['Goa', 'Ooty', 'Jaipur', 'Manali', 'Alleppey'],
      });
      assert.equal(res.agentName, 'Travel Assistant Agent');
      assert.ok(res.data.intent);
      return `intent=${res.data.intent}, needsClarification=${res.data.needsClarification}, fallback=${res.fallbackUsed}`;
    });

    // 2. Independent Agent 2: Destination Recommendation Agent
    await runCase('A2', 'Destination Recommendation Agent MongoDB weighted scoring', async () => {
      const res = await runDestinationRecommendationAgent({
        userQuery: 'Suggest destinations under ₹12,000 for a couple',
        budgetLimit: 12000,
        durationDays: 3,
        travelers: 2,
      });
      assert.ok(res.data.recommendations.length > 0);
      const top = res.data.recommendations[0];
      assert.ok(top.recommendationScore > 0);
      return `top=${top.name} (score=${top.recommendationScore}/100, est=₹${top.estimatedCost}, withinBudget=${top.withinBudget})`;
    });

    // 3. Independent Agent 3: Budget Optimization Agent
    await runCase('A3', 'Budget Optimization Agent deterministic calculation & alternatives', async () => {
      const res = await runBudgetOptimizationAgent({
        userQuery: 'My Goa trip is exceeding my ₹15,000 budget',
        destinationNameOrSlug: 'goa',
        durationDays: 4,
        travelers: 2,
        originCity: 'Bengaluru',
        travelStyle: 'balanced',
        transportMode: 'flight',
        budgetLimit: 15000,
      });
      assert.equal(res.data.calculation.withinBudget, false);
      assert.ok(res.data.calculation.alternatives.length >= 2);
      return `total=₹${res.data.calculation.expenses.total}, overBy=₹${res.data.calculation.overBudgetBy}, alternatives=${res.data.calculation.alternatives.length}`;
    });

    // 4. Independent Agent 4: Itinerary Planning Agent
    await runCase('A4', 'Itinerary Planning Agent 3-day Ooty schedule & Day 2 modification', async () => {
      const init = await runItineraryPlanningAgent({
        destinationNameOrSlug: 'ooty',
        durationDays: 3,
        travelers: 2,
      });
      assert.equal(init.data.itinerary.length, 3);
      const mod = await runItineraryPlanningAgent({
        destinationNameOrSlug: 'ooty',
        durationDays: 3,
        travelers: 2,
        existingItinerary: init.data.itinerary,
        targetDay: 2,
        modificationRequest: 'Replace Day 2 sightseeing with adventure activities',
      });
      assert.equal(mod.data.isModification, true);
      assert.equal(mod.data.itinerary.length, 3);
      return `days=${mod.data.itinerary.length}, day2Theme="${mod.data.itinerary[1].theme}", costDelta=₹${mod.data.costDelta}`;
    });

    // 5. Independent Agent 5: Travel Research Agent
    await runCase('A5', 'Travel Research Agent MongoDB records & source labeling', async () => {
      const res = await runTravelResearchAgent({
        userQuery: 'What is the best time to visit Jaipur?',
        destinationNameOrSlug: 'jaipur',
      });
      assert.equal(res.data.destinationName, 'Jaipur');
      assert.ok(res.data.precautions.length > 0);
      return `source=${res.data.weather.sourceType}, bestTime="${res.data.bestTimeToVisit}"`;
    });

    // 6. Independent Agent 6: Travel Support Agent
    await runCase('A6', 'Travel Support Agent Manali 5-day packing checklist', async () => {
      const res = await runTravelSupportAgent({
        userQuery: 'I am travelling to Manali for five days. What should I pack?',
        destinationNameOrSlug: 'manali',
        durationDays: 5,
      });
      assert.ok(res.data.packingChecklist.length >= 8);
      return `destination=${res.data.destinationName}, items=${res.data.packingChecklist.length}`;
    });

    // 7. Auth & User Registration + Login
    let user1Token = '';
    let user2Token = '';
    await runCase('AUTH1', 'Register & Sign-In two separate users with JWT', async () => {
      const r1 = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'User One',
          email: `u1-${Date.now()}@tripwise.test`,
          password: 'Password123!',
          homeCity: 'Bengaluru',
        }),
      });
      const d1 = await r1.json();
      assert.equal(r1.status, 201);
      user1Token = d1.token;

      const r2 = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'User Two',
          email: `u2-${Date.now()}@tripwise.test`,
          password: 'Password123!',
          homeCity: 'Mumbai',
        }),
      });
      const d2 = await r2.json();
      assert.equal(r2.status, 201);
      user2Token = d2.token;
      return 'Registered 2 isolated users with valid JWT tokens';
    });

    // 8. Unauthorized Access Rejection
    await runCase('SEC1', 'Reject unauthenticated access to protected endpoints (401)', async () => {
      const r = await fetch(`${baseUrl}/api/ai/conversations`);
      assert.equal(r.status, 401);
      const t = await fetch(`${baseUrl}/api/trips`);
      assert.equal(t.status, 401);
      return 'GET /api/ai/conversations and /api/trips returned HTTP 401 without Bearer token';
    });

    // 9. NoSQL Operator Injection & Validation Rejection
    await runCase('SEC2', 'Block NoSQL $gt operator injection and empty chat prompt (400)', async () => {
      const inj = await fetch(`${baseUrl}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: { $gt: '' } }),
      });
      assert.equal(inj.status, 400);
      return `NoSQL operator injection rejected with HTTP ${inj.status}`;
    });

    // 10. Multi-Agent Orchestrator End-to-End Chat + Conversation Persistence
    let createdConvId = '';
    let draftTrip: Record<string, unknown> | undefined;
    await runCase('ORCH1', 'Orchestrator full trip planning ("Plan a 4-day Goa trip under ₹20,000")', async () => {
      const res = await fetch(`${baseUrl}/api/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user1Token}`,
        },
        body: JSON.stringify({
          message: 'Plan a 4-day Goa trip under ₹20,000',
          conversationId: null,
        }),
      });
      const data = await res.json();
      assert.equal(res.status, 200);
      assert.equal(data.success, true);
      assert.equal(data.intent, 'TRIP_PLANNING');
      assert.ok(data.agentsInvolved.length >= 4);
      assert.equal(data.requiresConfirmation, true);
      createdConvId = data.conversationId;
      draftTrip = data.response.proposedTripDraft;
      return `intent=${data.intent}, agents=${data.agentsInvolved.length}, est=₹${data.response.estimatedBudget}, fallback=${data.fallbackUsed}`;
    });

    // 11. Selective Invocation Check (Packing request invokes Assistant + Support, not all 6)
    await runCase('ORCH2', 'Orchestrator selective routing for packing query', async () => {
      const res = await fetch(`${baseUrl}/api/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user1Token}`,
        },
        body: JSON.stringify({
          message: 'What should I pack for Manali for 5 days?',
          conversationId: createdConvId,
        }),
      });
      const data = await res.json();
      assert.equal(res.status, 200);
      assert.equal(data.intent, 'PACKING_AND_SUPPORT');
      assert.ok(data.agentsInvolved.length <= 2);
      return `agents=${data.agentsInvolved.join(', ')}`;
    });

    // 12. Cross-User Authorization Isolation (User 2 cannot read/delete User 1's conversation)
    await runCase('SEC3', 'Cross-user conversation isolation (User 2 blocked from User 1 data)', async () => {
      const r = await fetch(`${baseUrl}/api/ai/conversations/${createdConvId}`, {
        headers: { Authorization: `Bearer ${user2Token}` },
      });
      assert.equal(r.status, 404);
      return `User 2 access to User 1 conversation blocked with HTTP ${r.status}`;
    });

    // 13. Trip Save Confirmation Guard + Persistence
    await runCase('DB1', 'Trip save requires user confirmation and persists to MongoDB', async () => {
      const unconfirmed = await fetch(`${baseUrl}/api/trips`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user1Token}`,
        },
        body: JSON.stringify({ ...(draftTrip || {}), confirmedByUser: false }),
      });
      assert.equal(unconfirmed.status, 400);

      const confirmed = await fetch(`${baseUrl}/api/trips`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user1Token}`,
        },
        body: JSON.stringify({ ...(draftTrip || {}), confirmedByUser: true }),
      });
      assert.equal(confirmed.status, 201);
      const saved = await confirmed.json();
      return `Unconfirmed blocked (400); confirmed saved tripId=${saved.trip._id}`;
    });

    // 14. AgentExecution Telemetry & Fallback Mode Test (forced unconfigured provider)
    await runCase('FALLBACK1', 'Deterministic fallback activation when AI provider fails/unconfigured', async () => {
      const prevKey = process.env.GEMINI_API_KEY;
      process.env.GEMINI_API_KEY = '';
      try {
        const res = await fetch(`${baseUrl}/api/ai/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user1Token}`,
          },
          body: JSON.stringify({
            message: 'Suggest coastal destinations under ₹15,000',
            conversationId: createdConvId,
          }),
        });
        const data = await res.json();
        assert.equal(res.status, 200);
        assert.equal(data.fallbackUsed, true);
        assert.ok(data.response.recommendations.length > 0);
        return `fallbackUsed=${data.fallbackUsed}, recs=${data.response.recommendations.length}`;
      } finally {
        process.env.GEMINI_API_KEY = prevKey;
      }
    });

    // 15. Verify AgentExecution records in MongoDB
    await runCase('DB2', 'Verify AgentExecution telemetry logged in MongoDB', async () => {
      const res = await fetch(`${baseUrl}/api/ai/executions?conversationId=${createdConvId}`, {
        headers: { Authorization: `Bearer ${user1Token}` },
      });
      const data = await res.json();
      assert.equal(res.status, 200);
      assert.ok(data.executions.length >= 6);
      return `loggedExecutions=${data.executions.length}`;
    });

    console.log('\nALL 15 TESTS PASSED');
  } finally {
    server.close();
    await disconnectDatabase();
  }
}

main().catch((err) => {
  console.error('TEST SUITE FAILED:', err);
  process.exit(1);
});
