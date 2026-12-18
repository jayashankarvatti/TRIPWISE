import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDatabase, getDatabaseStatus } from './backend/config/db.js';
import { ensureDestinationsSeeded } from './backend/data/seedDestinations.js';
import { sanitizeNoSqlInput } from './backend/middleware/validateRequest.js';
import aiRoutes from './backend/routes/aiRoutes.js';
import authRoutes from './backend/routes/authRoutes.js';
import tripRoutes from './backend/routes/tripRoutes.js';
import { getProviderStatus } from './backend/ai/providers/providerFactory.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function createApp() {
  await connectDatabase();
  await ensureDestinationsSeeded();

  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '1mb' }));
  app.use(sanitizeNoSqlInput);

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'TripWise MERN Multi-Agent Backend',
      database: getDatabaseStatus(),
      ai: getProviderStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api', tripRoutes);
  app.use('/api/ai', aiRoutes);

  // Error handler for malformed JSON payloads
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      const message = err instanceof Error ? err.message : 'Internal server error';
      res.status(400).json({ success: false, error: message });
    }
  );

  return app;
}

async function startServer() {
  const app = await createApp();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`TripWise server running at http://localhost:${port}`);
  });
}

// Start HTTP server only when executed directly (not when imported by test runner)
const isDirectExecution =
  process.argv[1] &&
  (process.argv[1].endsWith('server.ts') || process.argv[1].endsWith('server.js'));

if (isDirectExecution) {
  startServer().catch((err) => {
    console.error('Failed to start TripWise server:', err);
    process.exit(1);
  });
}
