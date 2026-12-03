import express from 'express';
import { seedDatabase } from './seed.ts';
import { apiRouter } from './routes.ts';

let seeded = false;

export function createApiApp(): express.Express {
  if (!seeded) {
    seedDatabase();
    seeded = true;
  }

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', app: 'Career Guide' });
  });

  app.use('/api', apiRouter);

  // Error handler for API routes
  app.use('/api', (err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('API Error:', err);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  return app;
}
