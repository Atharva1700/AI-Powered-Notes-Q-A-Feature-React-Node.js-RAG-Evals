import { Router } from 'express';
import { z } from 'zod';
import { answerQuestion } from '../services/qaService';
import { indexExists } from '../services/vectorStore';

export const askRouter = Router();

const askSchema = z.object({
  question: z.string().min(1).max(2000),
  tagFilter: z.array(z.string()).optional(),
  topK: z.number().int().min(1).max(20).optional(),
});

askRouter.post('/', async (req, res) => {
  const parsed = askSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid request.', details: parsed.error.flatten() });
    return;
  }

  if (!indexExists()) {
    res.status(503).json({
      error:
        'No FAISS index found yet. Seed some notes and run `npm run index:build --workspace=server` first.',
    });
    return;
  }

  try {
    const { question, tagFilter, topK } = parsed.data;
    const result = await answerQuestion(question, { tagFilter, topK });
    res.json(result);
  } catch (err) {
    console.error('[POST /ask] failed', err);
    res.status(500).json({ error: 'Failed to answer question.' });
  }
});
