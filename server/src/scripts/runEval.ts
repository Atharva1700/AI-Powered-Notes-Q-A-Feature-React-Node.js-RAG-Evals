/**
 * Runs the full RAG pipeline (retrieval + generation) against every case in
 * evalDataset.ts, scores each with the Ragas-style metrics in
 * services/ragasMetrics.ts, and writes a JSON report + console summary.
 *
 * Usage:
 *   npm run eval --workspace=server
 *   npm run eval --workspace=server -- --limit=10        (quick smoke test)
 *   npm run eval --workspace=server -- --tag=chunking-v2 (label this run)
 */

import fs from 'fs';
import path from 'path';
import { evalSet, type EvalCase } from './evalDataset';
import { retrieveRelevantChunks } from '../services/retriever';
import { generateGroundedAnswer } from '../services/claudeClient';
import { computeFaithfulness, computeRetrievalMetrics } from '../services/ragasMetrics';
import { pool } from '../db/pool';
import type { RetrievedChunk } from '../types';

interface CaseResult {
  id: string;
  question: string;
  category: EvalCase['category'];
  answer: string;
  groundTruth: string;
  faithfulness: number;
  contextPrecision: number;
  contextRecall: number;
  retrievedNoteTitles: string[];
  expectedNoteTitles: string[];
  totalClaims: number;
  supportedClaims: number;
}

function parseArgs() {
  const args = process.argv.slice(2);
  const limitArg = args.find((a) => a.startsWith('--limit='));
  const tagArg = args.find((a) => a.startsWith('--tag='));
  return {
    limit: limitArg ? parseInt(limitArg.split('=')[1], 10) : undefined,
    tag: tagArg ? tagArg.split('=')[1] : 'run',
  };
}

function mean(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

async function runCase(testCase: EvalCase): Promise<CaseResult> {
  const chunks: RetrievedChunk[] = await retrieveRelevantChunks(testCase.question, { topK: 5 });
  const { answer } = await generateGroundedAnswer(testCase.question, chunks);

  const [faithfulness, retrieval] = await Promise.all([
    computeFaithfulness(answer, chunks),
    Promise.resolve(computeRetrievalMetrics(chunks, testCase.expectedNoteTitles)),
  ]);

  return {
    id: testCase.id,
    question: testCase.question,
    category: testCase.category,
    answer,
    groundTruth: testCase.groundTruth,
    faithfulness: faithfulness.score,
    contextPrecision: retrieval.precision,
    contextRecall: retrieval.recall,
    retrievedNoteTitles: retrieval.retrievedNoteTitles,
    expectedNoteTitles: retrieval.expectedNoteTitles,
    totalClaims: faithfulness.totalClaims,
    supportedClaims: faithfulness.supportedClaims,
  };
}

async function main() {
  const { limit, tag } = parseArgs();
  const cases = limit ? evalSet.slice(0, limit) : evalSet;

  console.log(`[eval] running ${cases.length} cases (tag="${tag}")...\n`);

  const results: CaseResult[] = [];
  for (let i = 0; i < cases.length; i++) {
    const c = cases[i];
    process.stdout.write(`  [${i + 1}/${cases.length}] ${c.id} ${c.question.slice(0, 60)}...`);
    try {
      const result = await runCase(c);
      results.push(result);
      console.log(
        ` faithfulness=${result.faithfulness.toFixed(2)} precision=${result.contextPrecision.toFixed(2)} recall=${result.contextRecall.toFixed(2)}`
      );
    } catch (err) {
      console.log(' FAILED');
      console.error(`    error:`, err instanceof Error ? err.message : err);
    }
  }

  const overall = {
    faithfulness: mean(results.map((r) => r.faithfulness)),
    contextPrecision: mean(results.map((r) => r.contextPrecision)),
    contextRecall: mean(results.map((r) => r.contextRecall)),
  };

  const byCategory: Record<string, { faithfulness: number; contextPrecision: number; contextRecall: number; n: number }> = {};
  for (const cat of ['single-fact', 'synthesis', 'cross-note', 'unanswerable'] as const) {
    const subset = results.filter((r) => r.category === cat);
    if (subset.length === 0) continue;
    byCategory[cat] = {
      faithfulness: mean(subset.map((r) => r.faithfulness)),
      contextPrecision: mean(subset.map((r) => r.contextPrecision)),
      contextRecall: mean(subset.map((r) => r.contextRecall)),
      n: subset.length,
    };
  }

  console.log('\n=== Overall ===');
  console.log(`  Faithfulness:      ${overall.faithfulness.toFixed(3)}`);
  console.log(`  Context Precision: ${overall.contextPrecision.toFixed(3)}`);
  console.log(`  Context Recall:    ${overall.contextRecall.toFixed(3)}`);

  console.log('\n=== By Category ===');
  for (const [cat, m] of Object.entries(byCategory)) {
    console.log(
      `  ${cat.padEnd(14)} (n=${m.n})  faithfulness=${m.faithfulness.toFixed(3)}  precision=${m.contextPrecision.toFixed(3)}  recall=${m.contextRecall.toFixed(3)}`
    );
  }

  const outDir = path.join(__dirname, '..', '..', '..', 'evals', 'results');
  fs.mkdirSync(outDir, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outPath = path.join(outDir, `${timestamp}-${tag}.json`);
  fs.writeFileSync(
    outPath,
    JSON.stringify({ tag, timestamp, overall, byCategory, results }, null, 2)
  );
  console.log(`\n[eval] full report written to ${outPath}`);

  await pool.end();
}

main().catch((err) => {
  console.error('[eval] fatal error:', err);
  process.exit(1);
});
