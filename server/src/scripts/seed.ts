import { deleteAllChunks, deleteAllNotes, insertChunks, insertNote } from '../db/notesRepository';
import { chunkNoteContent } from '../services/chunking';
import { seedNotes } from './seedData';
import { pool } from '../db/pool';

async function seed() {
  console.log(`[seed] clearing existing notes/chunks...`);
  await deleteAllChunks();
  await deleteAllNotes();

  console.log(`[seed] inserting ${seedNotes.length} notes...`);
  let totalChunks = 0;

  for (const seedNote of seedNotes) {
    const note = await insertNote(seedNote.title, seedNote.content, seedNote.tags);
    const chunks = chunkNoteContent(note.content);

    await insertChunks(
      chunks.map((c, i) => ({
        noteId: note.id,
        chunkIndex: i,
        content: c.content,
        tokenCount: c.tokenCount,
      }))
    );

    totalChunks += chunks.length;
    console.log(`  - "${note.title}" -> ${chunks.length} chunk(s)`);
  }

  console.log(`[seed] done. ${seedNotes.length} notes, ${totalChunks} chunks total.`);
  console.log(`[seed] next: npm run index:build --workspace=server`);
  await pool.end();
}

seed().catch((err) => {
  console.error('[seed] failed:', err);
  process.exit(1);
});
