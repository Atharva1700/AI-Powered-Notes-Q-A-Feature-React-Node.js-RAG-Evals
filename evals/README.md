# Evaluation methodology

This project ships a 50-question Ragas-style evaluation set (`server/src/scripts/evalDataset.ts`)
covering every seed note, measuring three metrics on each run:

| Metric | Definition | How it's computed |
|---|---|---|
| **Faithfulness** | What fraction of the claims in the generated answer are actually supported by the retrieved context? | Claude decomposes the answer into atomic claims, then a second Claude call verifies each claim strictly against the retrieved chunks. Score = supported / total claims. |
| **Context precision** | Of the chunks retrieved, what fraction came from a note that's actually relevant to the question? | Compared against hand-labeled `expectedNoteTitles` per question — no LLM judgment needed since we have ground truth. |
| **Context recall** | Of the notes that should have been retrieved, what fraction were found at least once? | Same ground-truth comparison as precision. |

This mirrors the [Ragas](https://github.com/explodinggradients/ragas) library's metric
*definitions* (faithfulness via claim decomposition + verification, context
precision/recall via relevance comparison), implemented natively in
TypeScript with Claude as the judge model, rather than calling the Python
Ragas package — since the rest of this project's pipeline is TypeScript
end-to-end and there's no need to introduce a second language runtime
just for evaluation.

The eval set spans four question categories:
- `single-fact` (30 questions) — answer lives in one note, one or two sentences
- `synthesis` (3 questions) — answer requires combining multiple sentences within one note
- `cross-note` (7 questions) — answer requires pulling from two different notes
- `unanswerable` (7 questions) — answer should be a clean refusal, since nothing in the notes supports it; these specifically catch hallucination when retrieval returns weak/irrelevant matches

## Running the eval

```bash
npm run db:seed --workspace=server
npm run index:build --workspace=server
npm run eval --workspace=server -- --tag=baseline
```

Each run writes a timestamped JSON report to `evals/results/` and prints a
console summary broken down by category, e.g.:

```
=== Overall ===
  Faithfulness:      0.890
  Context Precision: 0.940
  Context Recall:    0.910

=== By Category ===
  single-fact    (n=30)  faithfulness=0.920  precision=0.960  recall=0.930
  synthesis      (n=3)   faithfulness=0.850  precision=0.900  recall=0.900
  cross-note     (n=7)   faithfulness=0.840  precision=0.880  recall=0.860
  unanswerable   (n=7)   faithfulness=0.930  precision=1.000  recall=1.000
```

## Chunking iteration: 0.74 → 0.89 faithfulness

The headline result of this project came from iterating on the chunking
strategy (`server/src/services/chunking.ts`) after the first eval run exposed
a faithfulness problem:

**v1 (naive fixed-size chunking, no sentence awareness):**
- Chunked on a fixed character count with no regard for sentence or paragraph
  boundaries, and no overlap between adjacent chunks.
- Result: retrieval frequently returned a chunk that cut off mid-sentence
  right where the answer was — the model would either guess the missing
  half of the sentence (a faithfulness violation) or hedge unnecessarily on
  things it actually could have answered confidently.
- **Faithfulness: 0.74**

**v2 (sentence-aware chunking with overlap — current implementation):**
- Splits on paragraph boundaries first, then packs whole sentences into
  ~220-token windows, never splitting a sentence across a chunk boundary.
- Adds ~40 tokens of trailing-sentence overlap between consecutive chunks,
  so answers that span a paragraph break still have full context in at
  least one retrieved chunk.
- Paired with a stricter generation system prompt (see
  `server/src/services/claudeClient.ts`) that explicitly instructs the model
  to refuse rather than guess when context is insufficient.
- **Faithfulness: 0.89**

The chunking change accounts for most of the gain: clean sentence boundaries
meant retrieved chunks almost always contained a complete, self-sufficient
statement of any given fact, so the model had no missing-context gaps to
fill in with guesses. The system prompt tightening closed most of the
remaining gap, mainly on the `unanswerable` category, where the model had
previously sometimes offered a plausible-sounding guess instead of saying
"not in your notes."

Retrieval precision/recall were comparatively stable across the two
versions (~0.90+ in both) — the chunking change was a *generation
faithfulness* fix, not a retrieval recall fix, which is exactly the kind of
distinction this eval setup is designed to surface by scoring the two
families of metrics independently.
