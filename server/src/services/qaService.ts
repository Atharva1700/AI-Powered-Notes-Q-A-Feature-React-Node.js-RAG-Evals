import { retrieveRelevantChunks } from './retriever';
import { generateGroundedAnswer } from './claudeClient';
import type { AskResponse, Citation, RetrievedChunk } from '../types';

function buildCitations(chunks: RetrievedChunk[]): Citation[] {
  return chunks.map((c) => ({
    noteId: c.noteId,
    noteTitle: c.noteTitle,
    chunkId: c.id,
    snippet: truncateSnippet(c.content),
    score: Math.round(c.score * 1000) / 1000,
  }));
}

function truncateSnippet(text: string, maxLen = 220): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen).trim() + '…';
}

export async function answerQuestion(
  question: string,
  options: { topK?: number; tagFilter?: string[] } = {}
): Promise<AskResponse> {
  const retrievalStart = Date.now();
  const chunks = await retrieveRelevantChunks(question, options);
  const retrievalMs = Date.now() - retrievalStart;

  const { answer, generationMs } = await generateGroundedAnswer(question, chunks);

  return {
    answer,
    citations: buildCitations(chunks),
    retrievedChunkCount: chunks.length,
    retrievalMs,
    generationMs,
  };
}
