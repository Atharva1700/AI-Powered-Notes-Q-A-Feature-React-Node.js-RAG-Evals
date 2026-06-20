import { Router } from 'express';
import { indexExists, loadIndexMetadata } from '../services/vectorStore';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  let indexInfo: { exists: boolean; vectorCount?: number; model?: string; builtAt?: string } = {
    exists: false,
  };

  if (indexExists()) {
    try {
      const meta = loadIndexMetadata();
      indexInfo = {
        exists: true,
        vectorCount: meta.vectors.length,
        model: meta.model,
        builtAt: meta.builtAt,
      };
    } catch {
      indexInfo = { exists: false };
    }
  }

  res.json({ status: 'ok', index: indexInfo, timestamp: new Date().toISOString() });
});
