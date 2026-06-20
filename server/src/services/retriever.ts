import { embedQuery } from './embeddings';
import { searchIndex, distanceToSimilarity } from './vectorStore';
import { getChunksByIds } from '../db/notesRepository';
import { config } from '../config';
import type { RetrievedChunk } from '../types';

export interface RetrieveOptions {
  topK?: number;
  tagFilter?: string[];
}

/**
 * Retrieve the top-K most relevant note chunks for a question.
 *
 * Flow: embed the query -> FAISS nearest-neighbor search -> hydrate the
 * matched chunk ids against Postgres (to get text + note title/tags) ->
 * optionally post-filter by tag -> attach a similarity score.
 *
 * Tag filtering happens *after* vector search rather than as a pre-filter
 * in FAISS (which doesn't support metadata filtering on a flat index).
 * For a personal-notes-scale corpus this is fine: we over-fetch a larger
 * candidate pool when a tag filter is present, then trim to topK.
 */
export async function retrieveRelevantChunks(
  question: string,
  options: RetrieveOptions = {}
): Promise<RetrievedChunk[]> {
  const topK = options.topK ?? config.retrievalTopK;
  const tagFilter = options.tagFilter ?? [];

  const queryEmbedding = await embedQuery(question);

  // Over-fetch when filtering by tag, since some candidates will be dropped.
  const fetchK = tagFilter.length > 0 ? topK * 4 : topK;
  const searchResults = searchIndex(queryEmbedding, fetchK);

  if (searchResults.length === 0) return [];

  const chunkRows = await getChunksByIds(searchResults.map((r) => r.chunkId));
  const chunkById = new Map(chunkRows.map((c) => [c.id, c]));

  const hydrated: RetrievedChunk[] = [];
  for (const result of searchResults) {
    const chunk = chunkById.get(result.chunkId);
    if (!chunk) continue; // stale index entry (note was deleted after index build)

    if (tagFilter.length > 0) {
      const hasMatch = chunk.noteTags.some((t) => tagFilter.includes(t));
      if (!hasMatch) continue;
    }

    hydrated.push({
      ...chunk,
      score: distanceToSimilarity(result.distance),
    });

    if (hydrated.length >= topK) break;
  }

  return hydrated;
}
