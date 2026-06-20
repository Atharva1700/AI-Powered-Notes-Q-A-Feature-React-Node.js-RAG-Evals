/**
 * Ragas-style evaluation metrics, implemented as Claude-as-judge calls.
 *
 * This mirrors the methodology of the Ragas library (https://github.com/explodinggradients/ragas)
 * rather than calling Ragas directly, since Ragas is a Python package and this
 * project's pipeline is TypeScript end-to-end. The metric *definitions* are
 * the same ones Ragas uses:
 *
 * Faithfulness: decompose the generated answer into atomic factual claims,
 * then check what fraction of those claims are actually supported by the
 * retrieved context. Score = (# supported claims) / (# total claims).
 * This catches hallucination even when the final answer "sounds" grounded.
 *
 * Context precision: of the chunks retrieved, what fraction were actually
 * relevant to answering the question? Score = (# relevant chunks) / (# retrieved chunks).
 * This is computed against the eval set's `expectedNoteTitles` ground truth
 * (a chunk is "relevant" if its parent note is in the expected set) rather
 * than an LLM judgment, since we have explicit labels for this eval set —
 * this is more reliable than asking a model to guess relevance from scratch.
 *
 * Context recall: of the notes that SHOULD have been retrieved (per
 * expectedNoteTitles), what fraction were actually retrieved at least once?
 */

import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config';
import type { RetrievedChunk } from '../types';

const client = new Anthropic({ apiKey: config.anthropicApiKey });

// ---------- Faithfulness ----------

interface ClaimExtractionResult {
  claims: string[];
}

async function extractClaims(answer: string): Promise<string[]> {
  const message = await client.messages.create({
    model: config.claudeEvalModel,
    max_tokens: 1024,
    system: `You decompose a piece of text into a list of atomic factual claims.
Each claim should be a single, standalone, verifiable statement.
Respond ONLY with valid JSON matching this shape, no preamble or markdown fences:
{"claims": ["claim 1", "claim 2", ...]}
If the text contains no verifiable factual claims (e.g. it's purely a refusal like "I don't know"), return {"claims": []}.`,
    messages: [{ role: 'user', content: `Text:\n\n${answer}` }],
  });

  const block = message.content.find((b) => b.type === 'text');
  const raw = block && block.type === 'text' ? block.text : '{"claims":[]}';
  try {
    const parsed: ClaimExtractionResult = JSON.parse(stripFences(raw));
    return parsed.claims ?? [];
  } catch {
    return [];
  }
}

interface ClaimVerificationResult {
  verdicts: Array<{ claim: string; supported: boolean; reason: string }>;
}

async function verifyClaims(
  claims: string[],
  context: string
): Promise<ClaimVerificationResult['verdicts']> {
  if (claims.length === 0) return [];

  const message = await client.messages.create({
    model: config.claudeEvalModel,
    max_tokens: 2048,
    system: `You verify whether factual claims are supported by a given context.
A claim is "supported" only if the context directly states or clearly implies it.
Do not use outside knowledge — judge support strictly from the given context.
Respond ONLY with valid JSON matching this shape, no preamble or markdown fences:
{"verdicts": [{"claim": "...", "supported": true, "reason": "..."}, ...]}`,
    messages: [
      {
        role: 'user',
        content: `Context:\n\n${context}\n\n---\n\nClaims to verify:\n${claims.map((c, i) => `${i + 1}. ${c}`).join('\n')}`,
      },
    ],
  });

  const block = message.content.find((b) => b.type === 'text');
  const raw = block && block.type === 'text' ? block.text : '{"verdicts":[]}';
  try {
    const parsed: ClaimVerificationResult = JSON.parse(stripFences(raw));
    return parsed.verdicts ?? [];
  } catch {
    return [];
  }
}

function stripFences(text: string): string {
  return text.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '');
}

export interface FaithfulnessResult {
  score: number; // 0-1, or 1.0 if there were no claims to check (e.g. a clean refusal)
  totalClaims: number;
  supportedClaims: number;
  verdicts: Array<{ claim: string; supported: boolean; reason: string }>;
}

export async function computeFaithfulness(
  answer: string,
  contextChunks: RetrievedChunk[]
): Promise<FaithfulnessResult> {
  const context = contextChunks.map((c) => c.content).join('\n\n---\n\n');

  const claims = await extractClaims(answer);
  if (claims.length === 0) {
    // No factual claims to verify (e.g. "I don't know" responses) — treat as
    // fully faithful since there's nothing ungrounded being asserted.
    return { score: 1, totalClaims: 0, supportedClaims: 0, verdicts: [] };
  }

  const verdicts = await verifyClaims(claims, context);
  const supportedClaims = verdicts.filter((v) => v.supported).length;

  return {
    score: verdicts.length > 0 ? supportedClaims / verdicts.length : 1,
    totalClaims: claims.length,
    supportedClaims,
    verdicts,
  };
}

// ---------- Context precision / recall (label-based, not LLM-judged) ----------

export interface RetrievalMetrics {
  precision: number;
  recall: number;
  retrievedNoteTitles: string[];
  expectedNoteTitles: string[];
}

export function computeRetrievalMetrics(
  retrievedChunks: RetrievedChunk[],
  expectedNoteTitles: string[]
): RetrievalMetrics {
  const retrievedNoteTitles = [...new Set(retrievedChunks.map((c) => c.noteTitle))];

  // Special case: unanswerable questions expect zero relevant notes.
  // Precision/recall of 1.0 only if nothing irrelevant was forced in; we treat
  // "retrieved nothing strongly matching" leniently here since the generation
  // layer (faithfulness) is what actually catches hallucination on these cases.
  if (expectedNoteTitles.length === 0) {
    return {
      precision: retrievedNoteTitles.length === 0 ? 1 : 0,
      recall: 1, // vacuously true — nothing was expected
      retrievedNoteTitles,
      expectedNoteTitles,
    };
  }

  if (retrievedChunks.length === 0) {
    return { precision: 0, recall: 0, retrievedNoteTitles, expectedNoteTitles };
  }

  const relevantRetrieved = retrievedChunks.filter((c) =>
    expectedNoteTitles.includes(c.noteTitle)
  ).length;
  const precision = relevantRetrieved / retrievedChunks.length;

  const expectedFound = expectedNoteTitles.filter((t) => retrievedNoteTitles.includes(t)).length;
  const recall = expectedFound / expectedNoteTitles.length;

  return { precision, recall, retrievedNoteTitles, expectedNoteTitles };
}
