import fs from 'node:fs';
import express, { type ErrorRequestHandler } from 'express';
import cors from 'cors';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { config } from './config';
import { prisma } from './db';
import { HttpError } from './errors';
import { router } from './routes';
import { activeProvider } from './services/storage';
import { failInterruptedJobs } from './services/projects';
import { closeRenderer } from './services/render';

const app = express();
app.set('trust proxy', 1);

fs.mkdirSync(config.storageDir, { recursive: true });

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '1mb' }));
app.use('/storage', express.static(config.storageDir, { maxAge: '7d', immutable: true }));
app.use('/api', router);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ error: err.issues.map((i) => i.message).join(', ') });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  if (err instanceof Prisma.PrismaClientInitializationError) {
    res.status(503).json({ error: 'Database is not reachable. Is Postgres running? (pnpm db:up)' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: err instanceof Error ? err.message : 'Internal server error' });
};
app.use(errorHandler);

async function start() {
  try {
    await prisma.$connect();
    await failInterruptedJobs();
  } catch (err) {
    console.error('Could not connect to Postgres. Start it with `pnpm db:up` and run `pnpm db:migrate`.');
    console.error(err instanceof Error ? err.message : err);
  }

  const server = app.listen(config.port, config.host, () => {
    console.log(`API ready on http://${config.host}:${config.port}  (image storage: ${activeProvider})`);
  });

  const shutdown = async () => {
    server.close();
    await Promise.allSettled([closeRenderer(), prisma.$disconnect()]);
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

void start();
