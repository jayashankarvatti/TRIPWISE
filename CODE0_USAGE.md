# CODE0 Usage

## Start TripWise

Install dependencies and run the development server from the repository root:

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`. To use an external MongoDB database or a hosted AI provider, copy `.env.example` to `.env` and add credentials locally. Do not add credentials to source files, screenshots, or commits.

## Main application flows

1. Browse destinations and open the trip planner.
2. Use the AI assistant to request destination suggestions, a budget estimate, an itinerary, destination research, or a packing list.
3. Review the proposed plan and explicitly confirm it before saving.
4. Open **My Trips** to review saved plans.

AI provider keys are optional for local use; the backend uses deterministic fallback behavior when a provider is not configured or available. Set `MONGODB_URI` for persistent storage. Without it, the embedded development database is temporary and resets when the server stops.

## API and verification

- Health status: `GET /api/health`
- API routes: `/api/auth`, `/api/destinations`, `/api/trips`, and `/api/ai`
- Run `npm run lint`, `npm run build`, and `npx tsx tests/runAgentTests.ts` to verify the app.
- AI system design: [AI_ARCHITECTURE.md](./AI_ARCHITECTURE.md)
