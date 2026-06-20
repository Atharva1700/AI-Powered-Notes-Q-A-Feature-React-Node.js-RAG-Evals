import { Router } from 'express';
import { z } from 'zod';
import { getAllNotes, getNoteById, insertNote } from '../db/notesRepository';

export const notesRouter = Router();

notesRouter.get('/', async (_req, res) => {
  try {
    const notes = await getAllNotes();
    res.json({ notes });
  } catch (err) {
    console.error('[GET /notes] failed', err);
    res.status(500).json({ error: 'Failed to fetch notes.' });
  }
});

notesRouter.get('/:id', async (req, res) => {
  try {
    const note = await getNoteById(req.params.id);
    if (!note) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }
    res.json({ note });
  } catch (err) {
    console.error('[GET /notes/:id] failed', err);
    res.status(500).json({ error: 'Failed to fetch note.' });
  }
});

const createNoteSchema = z.object({
  title: z.string().min(1).max(300),
  content: z.string().min(1),
  tags: z.array(z.string()).default([]),
});

notesRouter.post('/', async (req, res) => {
  const parsed = createNoteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid note payload.', details: parsed.error.flatten() });
    return;
  }

  try {
    const { title, content, tags } = parsed.data;
    const note = await insertNote(title, content, tags);
    res.status(201).json({
      note,
      note_re_index_required:
        'Note created in Postgres but the FAISS index was not updated. Run `npm run index:build --workspace=server` to make it searchable.',
    });
  } catch (err) {
    console.error('[POST /notes] failed', err);
    res.status(500).json({ error: 'Failed to create note.' });
  }
});
