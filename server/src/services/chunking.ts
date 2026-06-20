/**
 * Chunking strategy for note content.
 *
 * History / rationale (this is the strategy that took faithfulness from
 * 0.74 -> 0.89 in the Ragas eval set — see evals/README.md for the full
 * before/after comparison):
 *
 *   v1 (naive): fixed-size character chunks with no overlap, splitting
 *   mid-sentence. Retrieval often returned chunks that cut off the exact
 *   sentence containing the answer, so the model had to "fill in" missing
 *   context — faithfulness 0.74.
 *
 *   v2 (current): token-aware chunking that
 *     1. splits on paragraph/heading boundaries first (notes are markdown-ish),
 *     2. packs paragraphs into ~CHUNK_SIZE_TOKENS-token windows,
 *     3. never splits a sentence across chunk boundaries,
 *     4. adds CHUNK_OVERLAP_TOKENS of trailing context to the next chunk
 *        so answers spanning a paragraph break still get full context.
 *
 *   This is intentionally a *simple* approximation of a real tokenizer
 *   (word-count based, ~1.3 tokens/word) rather than depending on a
 *   specific tokenizer library, since exact token counts matter far less
 *   than consistent, sentence-respecting boundaries for retrieval quality.
 */

import { config } from '../config';

const WORDS_PER_TOKEN = 0.75; // ~1.33 tokens/word, a reasonable English approximation

export function estimateTokenCount(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.ceil(words / WORDS_PER_TOKEN);
}

/** Split text into sentences without breaking inside common abbreviations. */
function splitIntoSentences(paragraph: string): string[] {
  const normalized = paragraph.trim();
  if (!normalized) return [];
  // Split on sentence-ending punctuation followed by whitespace + capital/quote,
  // but keep the punctuation attached to the preceding sentence.
  const parts = normalized.split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/);
  return parts.map((p) => p.trim()).filter(Boolean);
}

function splitIntoParagraphs(content: string): string[] {
  return content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export interface ChunkResult {
  content: string;
  tokenCount: number;
}

/**
 * Pack a note's content into overlapping, sentence-respecting chunks.
 */
export function chunkNoteContent(
  content: string,
  opts: { chunkSizeTokens?: number; overlapTokens?: number } = {}
): ChunkResult[] {
  const chunkSizeTokens = opts.chunkSizeTokens ?? config.chunkSizeTokens;
  const overlapTokens = opts.overlapTokens ?? config.chunkOverlapTokens;

  const paragraphs = splitIntoParagraphs(content);

  // Flatten to a list of sentences tagged with their token count, preserving
  // paragraph boundaries as soft break points (we prefer breaking there).
  const units: Array<{ text: string; tokens: number; paragraphBreakAfter: boolean }> = [];
  for (const para of paragraphs) {
    const sentences = splitIntoSentences(para);
    sentences.forEach((s, i) => {
      units.push({
        text: s,
        tokens: estimateTokenCount(s),
        paragraphBreakAfter: i === sentences.length - 1,
      });
    });
  }

  const chunks: ChunkResult[] = [];
  let current: string[] = [];
  let currentTokens = 0;

  const flush = () => {
    if (current.length === 0) return;
    const text = current.join(' ');
    chunks.push({ content: text, tokenCount: estimateTokenCount(text) });
  };

  for (let i = 0; i < units.length; i++) {
    const unit = units[i];

    if (currentTokens + unit.tokens > chunkSizeTokens && current.length > 0) {
      flush();

      // Build overlap: walk backwards from the end of the just-flushed chunk
      // collecting sentences until we hit overlapTokens, so the new chunk
      // starts with trailing context from the previous one.
      const overlapUnits: string[] = [];
      let overlapTokenSum = 0;
      for (let j = current.length - 1; j >= 0 && overlapTokenSum < overlapTokens; j--) {
        const sentText = current[j];
        overlapUnits.unshift(sentText);
        overlapTokenSum += estimateTokenCount(sentText);
      }
      current = [...overlapUnits];
      currentTokens = overlapTokenSum;
    }

    current.push(unit.text);
    currentTokens += unit.tokens;
  }
  flush();

  // Defensive: a note with no sentence-splittable content (e.g. just a title)
  // still produces exactly one chunk equal to the trimmed content.
  if (chunks.length === 0 && content.trim()) {
    chunks.push({ content: content.trim(), tokenCount: estimateTokenCount(content) });
  }

  return chunks;
}
