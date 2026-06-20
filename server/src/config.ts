import 'dotenv/config';

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optionalInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = parseInt(raw, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

export const config = {
  port: optionalInt('PORT', 4000),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',

  databaseUrl: required('DATABASE_URL'),

  anthropicApiKey: required('ANTHROPIC_API_KEY'),
  claudeModel: process.env.CLAUDE_MODEL ?? 'claude-sonnet-4-6',
  claudeEvalModel: process.env.CLAUDE_EVAL_MODEL ?? 'claude-haiku-4-5-20251001',

  voyageApiKey: process.env.VOYAGE_API_KEY ?? '',
  voyageModel: process.env.VOYAGE_MODEL ?? 'voyage-3.5-lite',

  retrievalTopK: optionalInt('RETRIEVAL_TOP_K', 5),
  chunkSizeTokens: optionalInt('CHUNK_SIZE_TOKENS', 220),
  chunkOverlapTokens: optionalInt('CHUNK_OVERLAP_TOKENS', 40),

  faissIndexDir: process.env.FAISS_INDEX_DIR ?? './data/index',
};
