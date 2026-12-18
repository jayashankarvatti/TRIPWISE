# TripWise — Smart AI Multi-Agent Travel Planner (MERN)

TripWise is a full-stack MERN (MongoDB, Express.js, React, Node.js) travel planning platform powered by **six specialized AI agents** coordinated by a **Central AI Orchestrator**.

## Overview

- **Unified Conversational Assistant**: Floating responsive AI assistant across Home, Trip Planner, Destination Explorer, Trip Details, and My Trips pages.
- **Six Specialized Agents**:
  1. **Travel Assistant Agent** — Conversational NLU, slot extraction, clarifying questions, and response synthesis.
  2. **Destination Recommendation Agent** — Weighted scoring over MongoDB destinations (`Budget Fit`, `Preference`, `Duration`, `Popularity`).
  3. **Budget Optimization Agent** — Deterministic INR cost calculations (`transport`, `stay`, `food`, `sightseeing`, `misc`) with concrete savings alternatives.
  4. **Itinerary Planning Agent** — Zone-grouped day-wise itineraries from curated MongoDB attractions plus confirmation-gated day modifications.
  5. **Travel Research Agent** — Seasonal guidance, cultural notes, transit tips, and precautions distinguishing stored data from live weather API readings.
  6. **Travel Support Agent** — Climate- and duration-tailored packing checklists and pre-departure preparation.
- **Central AI Orchestrator**: Routes requests selectively by intent, executes compatible agents in parallel (`Promise.all`), validates structured outputs with Zod, logs execution telemetry to MongoDB, and switches cleanly to deterministic fallback mode whenever an upstream AI provider is unavailable.

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express.js, TypeScript (`tsx`)
- **Database**: MongoDB & Mongoose (`MONGODB_URI` or automatic embedded `mongodb-memory-server`)
- **AI Providers**: `@google/genai` (`gemini-4-hydrogen` via Interactions API), OpenAI & Groq via `axios` provider abstraction
- **Security**: `jsonwebtoken` (JWT Bearer auth), `bcryptjs`, `express-rate-limit`, `zod`, NoSQL operator sanitization

## REST API Endpoints

### Authentication & Trips
- `POST /api/auth/register` — Create traveler account
- `POST /api/auth/login` — Authenticate and issue JWT
- `POST /api/auth/demo` — Launch isolated guest traveler session with sample trip
- `GET /api/auth/me` — Fetch authenticated profile
- `GET /api/destinations` / `GET /api/destinations/:slug` — Browse curated destinations
- `GET /api/trips` / `POST /api/trips` / `GET /api/trips/:id` / `PATCH /api/trips/:id` / `DELETE /api/trips/:id` — User-scoped trip management (mutations require `confirmedByUser: true`)

### AI Multi-Agent Endpoints
- `POST /api/ai/chat` — Central AI Orchestrator conversational endpoint
- `POST /api/ai/plan-trip` — End-to-end multi-agent trip blueprint
- `POST /api/ai/recommend-destinations` — Destination Recommendation Agent
- `POST /api/ai/optimize-budget` — Budget Optimization Agent
- `POST /api/ai/generate-itinerary` — Itinerary Planning Agent (generation & day modification)
- `POST /api/ai/research-destination` — Travel Research Agent
- `POST /api/ai/packing-list` — Travel Support Agent
- `GET /api/ai/conversations` / `GET /api/ai/conversations/:id` / `DELETE /api/ai/conversations/:id` — User-owned conversation history
- `GET /api/ai/executions` — User-owned `AgentExecution` telemetry logs
- `GET /api/ai/status` — Active AI provider status

## Database Design

- `users`: Traveler profiles, home city, bcrypt password hashes
- `destinations`: Curated destinations, hub transport cost matrices, tiered daily costs, zoned attractions, precautions, packing tags
- `trips`: User-owned saved plans (`expenses`, `itinerary`, `packingList`, `researchSummary`)
- `conversations`: User-owned conversation metadata and `activeContext`
- `messages`: Full chat turn log with `agentName`, `agentsInvolved`, `structuredData`, and `fallbackUsed`
- `agentexecutions`: Agent-level observability (`intent`, `agentName`, `executionStatus`, `executionDuration`, `outputSummary`)

## AI Fallback & Security

- If `GEMINI_API_KEY` (or configured provider) is missing, rate-limited (`429`), or times out, TripWise trips a fast circuit-breaker and executes deterministic MongoDB search, weighted scoring, INR financial calculation, zoned itinerary assembly, and rule-based packing checklists while notifying the user in the UI.
- See `AI_ARCHITECTURE.md` for detailed system architecture and `AI_TESTING.md` for the 15-case verified test report (`npx tsx tests/runAgentTests.ts`).

## Running Locally

```bash
npm install
npm run dev       # Starts Express + Vite on http://localhost:3000
npm run build     # Builds React SPA + Node server bundle
npm run lint      # Runs TypeScript type-checking
npx tsx tests/runAgentTests.ts
```
