import { getAllChunksWithNoteMeta } from '../db/notesRepository';
import { embedDocuments } from '../services/embeddings';
import { buildAndSaveIndex } from '../services/vectorStore';
import { config } from '../config';
import { pool } from '../db/pool';

async function buildIndex() {
  console.log('[index:build] loading chunks from Postgres...');
  const chunks = await getAllChunksWithNoteMeta();

  if (chunks.length === 0) {
    console.error('[index:build] no chunks found. Run `npm run db:seed --workspace=server` first.');
    process.exit(1);
  }

  console.log(`[index:build] embedding ${chunks.length} chunks via Voyage (${config.voyageModel})...`);
  const embeddings = await embedDocuments(chunks.map((c) => c.content));

  if (embeddings.length !== chunks.length) {
    throw new Error(
      `Embedding count (${embeddings.length}) does not match chunk count (${chunks.length})`
    );
  }

  console.log('[index:build] writing FAISS index to disk...');
  buildAndSaveIndex(
    chunks.map((c, i) => ({
      chunkId: c.id,
      noteId: c.noteId,
      embedding: embeddings[i],
    })),
    config.voyageModel
  );

  console.log(`[index:build] done. Indexed ${chunks.length} vectors at ${config.faissIndexDir}.`);
  await pool.end();
}

buildIndex().catch((err) => {
  console.error('[index:build] failed:', err);
  process.exit(1);
});
