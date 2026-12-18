# TripWise Multi-Agent AI Testing Report

This document records the automated integration and unit-level verification executed against the TripWise MERN backend (`tests/runAgentTests.ts`) running Express.js, Mongoose, embedded MongoDB (`mongodb-memory-server`), JWT authentication, the Central AI Orchestrator, and all six specialized agents.

## Test Execution Environment

- **Command**: `npx tsx tests/runAgentTests.ts`
- **Database**: MongoDB (via `mongodb-memory-server` with seeded `destinations` collection)
- **Active Provider Configured**: `gemini` (`gemini-4-hydrogen` via `@google/genai` Interactions API)
- **Observed Upstream Quota Behavior**: During live test execution, the sandbox `GEMINI_API_KEY` returned `429 Rate limit exceeded` (`limit: 20 requests per day on Free Tier`) or hit the 9s provider timeout, which tripped TripWise's 30s/60s circuit-breaker cooldown and exercised the deterministic fallback layer across downstream agents.

## Executed Test Matrix (15 / 15 Passed)

| ID | Test Scenario | Expected Outcome | Actual Observed Output | Duration | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **A1** | Travel Assistant Agent (`"I want to travel somewhere with mountains within ₹10,000."`) | Classifies intent, asks clarifying question for missing duration & travelers | `intent=GENERAL_ASSISTANT`, `needsClarification=true`, `fallback=true` | `14027 ms` | PASS |
| **A2** | Destination Recommendation Agent (`"Suggest destinations under ₹12,000 for a couple"`) | Queries MongoDB destinations, calculates weighted suitability score | `top=Coorg (score=80/100, est=₹10971, withinBudget=true)` | `10 ms` | PASS |
| **A3** | Budget Optimization Agent (`Goa`, 4d, 2 travelers, flight, ₹15,000 limit) | Deterministic breakdown flags overrun & returns cost-saving options | `total=₹42400, overBy=₹27400, alternatives=4` | `5 ms` | PASS |
| **A4** | Itinerary Planning Agent (3-day Ooty + Day 2 adventure modification) | Builds 3-day zoned schedule and replaces Day 2 on request | `days=3, day2Theme="Day 2: Adventure Focus", costDelta=₹0` | `6 ms` | PASS |
| **A5** | Travel Research Agent (`Jaipur`) | Returns MongoDB highlights & explicitly labels stored vs live weather | `source=STORED_SEASONAL_ESTIMATE, bestTime="October to March"` | `3 ms` | PASS |
| **A6** | Travel Support Agent (`Manali`, 5 days) | Generates mountain/cold-weather rule-based packing checklist | `destination=Manali, items=11` | `4 ms` | PASS |
| **AUTH1** | User Registration & JWT Sign-In | Registers two isolated accounts with bcrypt-hashed passwords & JWTs | Registered 2 isolated users with valid JWT tokens | `305 ms` | PASS |
| **SEC1** | Unauthorized Access Protection | Rejects unauthenticated `GET /api/ai/conversations` and `GET /api/trips` | Returned HTTP `401` without Bearer token | `8 ms` | PASS |
| **SEC2** | NoSQL Operator Injection & Input Validation | Rejects `{ message: { "$gt": "" } }` cleanly before DB/AI execution | Rejected with HTTP `400` | `3 ms` | PASS |
| **ORCH1** | Full Orchestrator Trip Planning (`"Plan a 4-day Goa trip under ₹20,000"`) | Coordinates assistant, recommendation, parallel specialist agents, auto-selects budget tier | `intent=TRIP_PLANNING, agents=6, est=₹16430, fallback=true` | `68 ms` | PASS |
| **ORCH2** | Selective Orchestrator Routing (`"What should I pack for Manali for 5 days?"`) | Invokes only Assistant + Support agents instead of all 6 | `agents=Travel Assistant Agent, Travel Support Agent` | `36 ms` | PASS |
| **SEC3** | Cross-User Conversation Authorization | Blocks User 2 from reading User 1's conversation ID | Returned HTTP `404` | `6 ms` | PASS |
| **DB1** | Trip Save Confirmation Guard & MongoDB Persistence | Rejects `confirmedByUser: false` (400); saves `confirmedByUser: true` (201) | Unconfirmed blocked (400); confirmed saved `tripId=6b24f5f2fcadca45acdb68c7` | `25 ms` | PASS |
| **FALLBACK1** | Explicit AI Provider Unavailability Fallback | Clears `GEMINI_API_KEY` and verifies seamless deterministic fallback | `fallbackUsed=true, recs=1` | `31 ms` | PASS |
| **DB2** | `AgentExecution` MongoDB Telemetry Persistence | Verifies orchestrator logs every agent invocation in `agentexecutions` | `loggedExecutions=10` | `7 ms` | PASS |

## Known Limitations

1. **Upstream Quota & Live Natural-Language Phrasing**: Under Free Tier Gemini quota exhaustion (`429`), natural-language summaries gracefully fall back to deterministic templates while preserving 100% of MongoDB destination scoring, financial calculations, itinerary zoning, and rule-based checklists. Full LLM prose generation activates automatically when a non-throttled `GEMINI_API_KEY`, `OPENAI_API_KEY`, or `GROQ_API_KEY` is configured.
2. **Weather API Dependency**: Live weather readings require `OPENWEATHER_API_KEY`; otherwise the Travel Research Agent explicitly tags climate guidance as `STORED_SEASONAL_ESTIMATE` and never fabricates real-time forecasts.
3. **Ephemeral vs. Persistent MongoDB**: When `MONGODB_URI` is unset, `mongodb-memory-server` provides a real MongoDB engine for development/testing whose state resets on server restart unless `MONGODB_URI` points to a persistent MongoDB cluster.
