import express from 'express';
import cors from 'cors';
import { config } from './config';
import { notesRouter } from './routes/notes';
import { askRouter } from './routes/ask';
import { healthRouter } from './routes/health';

const app = express();

app.use(cors({ origin: config.clientOrigin }));
app.use(express.json({ limit: '2mb' }));

app.use('/health', healthRouter);
app.use('/notes', notesRouter);
app.use('/ask', askRouter);

app.use((req, res) => {
  res.status(404).json({ error: `No route for ${req.method} ${req.path}` });
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[unhandled error]', err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(config.port, () => {
  console.log(`[server] listening on http://localhost:${config.port}`);
  console.log(`[server] CORS origin: ${config.clientOrigin}`);
});
