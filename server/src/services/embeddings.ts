/**
 * Embeddings via Voyage AI.
 *
 * Anthropic does not host an embeddings endpoint, so retrieval embeddings
 * are produced by Voyage AI (Anthropic's recommended embeddings partner —
 * see https://docs.claude.com/en/docs/build-with-claude/embeddings).
 * Claude itself is only used for grounded answer generation (see claudeClient.ts),
 * keeping a clean separation between "retrieval model" and "generation model"
 * that mirrors how most production RAG stacks are built.
 */

import { config } from '../config';

const VOYAGE_API_URL = 'https://api.voyageai.com/v1/embeddings';

interface VoyageEmbeddingResponse {
  data: Array<{ embedding: number[]; index: number }>;
  model: string;
  usage: { total_tokens: number };
}

async function callVoyage(
  input: string[],
  inputType: 'document' | 'query'
): Promise<number[][]> {
  if (!config.voyageApiKey) {
    throw new Error(
      'VOYAGE_API_KEY is not set. Get a key at https://dash.voyageai.com and add it to server/.env'
    );
  }

  const response = await fetch(VOYAGE_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.voyageApiKey}`,
    },
    body: JSON.stringify({
      input,
      model: config.voyageModel,
      input_type: inputType,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Voyage embeddings request failed (${response.status}): ${body}`);
  }

  const json = (await response.json()) as VoyageEmbeddingResponse;
  // Voyage returns results possibly out of order; sort by index to be safe.
  return json.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
}

const BATCH_SIZE = 64;

/** Embed note chunks for indexing. Batches requests to stay under API limits. */
export async function embedDocuments(texts: string[]): Promise<number[][]> {
  const results: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const embeddings = await callVoyage(batch, 'document');
    results.push(...embeddings);
  }
  return results;
}

/** Embed a single user query for retrieval. */
export async function embedQuery(text: string): Promise<number[]> {
  const [embedding] = await callVoyage([text], 'query');
  return embedding;
}
