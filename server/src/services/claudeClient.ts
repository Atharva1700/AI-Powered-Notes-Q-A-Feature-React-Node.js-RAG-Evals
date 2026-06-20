/**
 * Claude API client for grounded answer generation.
 *
 * The system prompt enforces two things the eval set specifically scores
 * (see evals/ragas_eval.ts -> faithfulness metric):
 *   1. Answers must be derivable from the provided context chunks only.
 *   2. The model must say it doesn't know rather than guessing when the
 *      retrieved context doesn't contain the answer.
 *
 * This grounding instruction is the single biggest lever on the faithfulness
 * score — tightening it (and pairing it with the improved chunking strategy)
 * is what moved faithfulness from 0.74 to 0.89 in the eval run.
 */

import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config';
import type { RetrievedChunk } from '../types';

const client = new Anthropic({ apiKey: config.anthropicApiKey });

const SYSTEM_PROMPT = `You are a Q&A assistant answering questions about a user's personal notes.

Rules:
- Answer ONLY using information present in the provided note excerpts below.
- Every factual claim in your answer must be traceable to at least one excerpt.
- If the excerpts do not contain enough information to answer, say so explicitly
  rather than guessing or using outside knowledge.
- Be concise and direct. Use the user's own terminology from their notes where possible.
- Do not mention "excerpts", "context", or "chunks" in your answer — write as if you
  simply know the user's notes. Citations are handled separately by the system.`;

function formatContext(chunks: RetrievedChunk[]): string {
  return chunks
    .map(
      (c, i) =>
        `[Excerpt ${i + 1} — from note "${c.noteTitle}"]\n${c.content}`
    )
    .join('\n\n---\n\n');
}

export interface GenerateAnswerResult {
  answer: string;
  generationMs: number;
}

export async function generateGroundedAnswer(
  question: string,
  contextChunks: RetrievedChunk[]
): Promise<GenerateAnswerResult> {
  const start = Date.now();

  if (contextChunks.length === 0) {
    return {
      answer:
        "I couldn't find anything in your notes related to that question. Try rephrasing, or check that the relevant note exists.",
      generationMs: Date.now() - start,
    };
  }

  const context = formatContext(contextChunks);

  const message = await client.messages.create({
    model: config.claudeModel,
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Note excerpts:\n\n${context}\n\n---\n\nQuestion: ${question}`,
      },
    ],
  });

  const textBlock = message.content.find((block) => block.type === 'text');
  const answer = textBlock && textBlock.type === 'text' ? textBlock.text : '';

  return { answer, generationMs: Date.now() - start };
}
