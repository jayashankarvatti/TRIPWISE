# TripWise Multi-Agent AI Architecture

## 1. System Overview

TripWise extends a MERN-stack travel planner (MongoDB, Mongoose, Express.js, React, Node.js) with a modular, backend-hosted multi-agent AI system. Rather than exposing six isolated chatbots or trusting LLM outputs for financial math or database mutations, all intelligence flows through a **Central AI Orchestrator** (`backend/ai/orchestrator/aiOrchestrator.ts`) running inside the Express backend.

## 2. Responsibilities of the Six Specialized Agents

1. **Travel Assistant Agent (`backend/ai/agents/travelAssistantAgent.ts`)**
   - Primary conversational NLU and synthesis layer.
   - Extracts structured slots (`intent`, `destination`, `originCity`, `durationDays`, `travelers`, `budgetLimit`, `travelStyle`, `transportMode`, `targetDay`, `modificationRequest`).
   - Detects under-specified queries (e.g., mountain destination within ₹10,000 without duration/travelers) and asks targeted clarifying questions.
2. **Destination Recommendation Agent (`backend/ai/agents/destinationRecommendationAgent.ts`)**
   - Retrieves curated destinations from MongoDB (`Destination` model).
   - Scores compatibility deterministically across four dimensions: Budget Fit (40 pts), Preference Match (25 pts), Duration Fit (20 pts), and Popularity (15 pts).
3. **Budget Optimization Agent (`backend/ai/agents/budgetOptimizationAgent.ts`)**
   - Delegates all numeric calculations to `budgetCalculatorTool.ts` (never allowing the LLM to invent prices).
   - Computes exact INR breakdowns (`transport`, `accommodation`, `food`, `sightseeing`, `miscellaneous`, `perPersonTotal`) and generates concrete savings alternatives (train vs. flight, stay tier shift, local dining, day count adjustment) with exact recalculated totals.
4. **Itinerary Planning Agent (`backend/ai/agents/itineraryPlanningAgent.ts`)**
   - Builds zone-clustered day-wise schedules strictly from MongoDB `Destination.attractions`.
   - Includes meal cues, rest windows, and per-day activity estimates.
   - Supports conversational modifications (e.g., replacing Day 2 with adventure activities) and emits a proposed diff requiring explicit user confirmation.
5. **Travel Research Agent (`backend/ai/agents/travelResearchAgent.ts`)**
   - Surfaces destination highlights, best-visit windows, months to avoid, cultural insights, local transport guidance, and precautions from MongoDB.
   - Optionally fetches live conditions via `OPENWEATHER_API_KEY` (`weatherResearchTool.ts`) and strictly tags responses as `LIVE_OPENWEATHER_API` or `STORED_SEASONAL_ESTIMATE`.
6. **Travel Support Agent (`backend/ai/agents/travelSupportAgent.ts`)**
   - Builds destination-, duration-, and climate-tag-aware packing checklists (`Documents`, `Mountain & Cold Layers`, `Coastal & Tropical Gear`, `Weather Protection`, `Health & Hygiene`), pre-departure reminders, and guidance for saved itineraries.

## 3. Agent Communication & Orchestration Logic

```
User Request -> POST /api/ai/chat
       │
       ▼
Central AI Orchestrator
  ├── 1. Load Conversation & activeContext (scoped by userId)
  ├── 2. Travel Assistant Agent (Intent + Slot Extraction)
  │        ├── If needsClarification -> Return clarifying prompt immediately
  │        └── Else route selectively by intent:
  │              ├── DESTINATION_DISCOVERY   -> Destination Recommendation Agent
  │              ├── BUDGET_OPTIMIZATION     -> Budget Optimization Agent
  │              ├── ITINERARY_GENERATION    -> Itinerary Planning Agent
  │              ├── ITINERARY_MODIFICATION  -> User Trip Lookup + Itinerary Agent
  │              ├── DESTINATION_RESEARCH    -> Travel Research Agent
  │              ├── PACKING_AND_SUPPORT     -> Travel Support Agent
  │              └── TRIP_PLANNING           -> Destination Agent
  │                                            └─► Parallel Promise.all([
  │                                                  Budget Agent,
  │                                                  Itinerary Agent,
  │                                                  Research Agent,
  │                                                  Support Agent
  │                                                ])
  ├── 3. Validate & Sanitize via Zod (aiResponseValidator.ts)
  └── 4. Persist Messages & AgentExecution logs to MongoDB
```

## 4. Provider Abstraction & Fallback Architecture

- **Provider Interface (`backend/ai/providers/aiProvider.ts`)**: Defines `generateText` and `generateStructured`. Implementations exist for:
  - `GeminiProvider`: Uses `@google/genai` `ai.interactions.create` (`gemini-4-hydrogen`) with JSON Schema `response_format` and function-calling support.
  - `OpenAIProvider` & `GroqProvider`: Uses `axios` against OpenAI-compatible chat completion endpoints.
- **Factory & Circuit Breaker (`backend/ai/providers/providerFactory.ts`)**: Switches provider via `AI_PROVIDER` env var without touching agent logic. Enforces 9s request timeouts, single-retry limits on transient faults, and a 30s–60s circuit-breaker cooldown on `429` quota exhaustion or timeouts so parallel multi-agent pipelines degrade instantaneously to deterministic MongoDB/tool fallbacks.

## 5. Tool Integration & Separation of Concerns

- `backend/ai/prompts/`: Pure prompt templates isolated from DB and Express logic.
- `backend/ai/tools/`: Deterministic domain services (`destinationSearchTool.ts`, `budgetCalculatorTool.ts`, `itineraryTool.ts`, `tripManagementTool.ts`, `weatherResearchTool.ts`).
- `backend/ai/validators/`: Strict Zod output validation and `<script>` sanitization before any response reaches React or MongoDB.

## 6. Database Interactions

- **Collections**: `users`, `destinations`, `trips`, `conversations`, `messages`, `agentexecutions`.
- **Indexes**: Compound indexes on `{ userId: 1, updatedAt: -1 }`, `{ conversationId: 1, createdAt: 1 }`, and `{ userId: 1, createdAt: -1 }`.

## 7. Security, Authorization & Guardrails

1. **Server-Only AI Keys**: Credentials stay strictly in `process.env` (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY`, `OPENWEATHER_API_KEY`).
2. **JWT Authentication**: `Authorization: Bearer <token>` held in React memory (never `localStorage` or `sessionStorage`).
3. **User-Level Ownership**: All queries on `trips`, `conversations`, `messages`, and `agentexecutions` filter by authenticated `req.user.id`.
4. **Confirmation Gates**: `POST /api/trips` and `PATCH /api/trips/:id` require `confirmedByUser: true` validated by Zod—agents never mutate saved trips autonomously.
5. **Input Defense**: Global `sanitizeNoSqlInput` middleware blocks `$`-prefixed MongoDB operator injection and `express-rate-limit` throttles AI and auth routes.
