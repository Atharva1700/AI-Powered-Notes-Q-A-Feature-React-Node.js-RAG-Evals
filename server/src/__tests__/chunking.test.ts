import { describe, it, expect } from 'vitest';
import { chunkNoteContent, estimateTokenCount } from '../services/chunking';

describe('estimateTokenCount', () => {
  it('returns 0 for empty input', () => {
    expect(estimateTokenCount('')).toBe(0);
  });

  it('scales roughly with word count', () => {
    const short = estimateTokenCount('hello world');
    const long = estimateTokenCount('hello world '.repeat(20));
    expect(long).toBeGreaterThan(short * 10);
  });
});

describe('chunkNoteContent', () => {
  it('returns a single chunk for short content', () => {
    const chunks = chunkNoteContent('This is a short note. It has two sentences.');
    expect(chunks).toHaveLength(1);
    expect(chunks[0].content).toContain('short note');
  });

  it('never splits a sentence across chunk boundaries', () => {
    const longParagraph = Array.from(
      { length: 40 },
      (_, i) => `This is sentence number ${i} in a long paragraph about testing.`
    ).join(' ');

    const chunks = chunkNoteContent(longParagraph, { chunkSizeTokens: 50, overlapTokens: 10 });
    expect(chunks.length).toBeGreaterThan(1);

    // Every chunk's content should be composed of whole sentences from the
    // source — i.e. each chunk, once trimmed, should start at a sentence
    // boundary (capital letter after the implicit split) and contain no
    // truncated trailing sentence fragment ending mid-word.
    for (const chunk of chunks) {
      expect(chunk.content.trim().length).toBeGreaterThan(0);
      // Should end in sentence-ending punctuation, not a truncated fragment.
      expect(chunk.content.trim()).toMatch(/[.!?]$/);
    }
  });

  it('produces overlapping context between consecutive chunks', () => {
    const longParagraph = Array.from(
      { length: 30 },
      (_, i) => `Sentence ${i} talks about topic ${i} in some detail here.`
    ).join(' ');

    const chunks = chunkNoteContent(longParagraph, { chunkSizeTokens: 40, overlapTokens: 15 });
    expect(chunks.length).toBeGreaterThan(1);

    // The start of chunk[1] should share at least one sentence with the
    // tail of chunk[0], proving overlap was actually applied.
    const firstChunkSentences = chunks[0].content.split(/(?<=[.!?])\s+/);
    const secondChunkSentences = chunks[1].content.split(/(?<=[.!?])\s+/);
    const overlapExists = firstChunkSentences.some((s) => secondChunkSentences.includes(s));
    expect(overlapExists).toBe(true);
  });

  it('respects paragraph boundaries when packing chunks', () => {
    const content = `Paragraph one has some content here. It spans two sentences.\n\nParagraph two is separate. It also has two sentences.`;
    const chunks = chunkNoteContent(content, { chunkSizeTokens: 8, overlapTokens: 2 });
    // With a tiny chunk size, paragraphs should still each contribute to the
    // chunk stream without sentences being garbled or merged incorrectly.
    const allText = chunks.map((c) => c.content).join(' ');
    expect(allText).toContain('Paragraph one');
    expect(allText).toContain('Paragraph two');
  });

  it('handles content with no terminal punctuation gracefully', () => {
    const chunks = chunkNoteContent('just a title with no period');
    expect(chunks).toHaveLength(1);
    expect(chunks[0].content).toBe('just a title with no period');
  });

  it('returns empty array for empty content', () => {
    const chunks = chunkNoteContent('');
    expect(chunks).toHaveLength(0);
  });
});
