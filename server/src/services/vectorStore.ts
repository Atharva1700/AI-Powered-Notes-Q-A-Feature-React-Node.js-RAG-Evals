/**
 * Flat vector index for chunk embeddings, persisted to disk.
 *
 * This implements the same algorithm as FAISS's IndexFlatL2 (exact
 * brute-force nearest-neighbor search over L2 distance) in pure TypeScript,
 * rather than depending on the faiss-node native binding. For a personal
 * notes collection (hundreds to low-thousands of chunks) exact brute-force
 * search is fast — a few milliseconds — and this removes the native-build
 * step (cmake/Python toolchain) that faiss-node requires, which is a real
 * source of "works on my machine, fails in CI/Docker" pain for a project
 * this size. If the corpus grows into the millions of vectors, swapping
 * this module for faiss-node or an external vector DB (pgvector, Pinecone)
 * is a drop-in replacement — the rest of the app only calls the functions
 * exported below, not any FAISS-specific API.
 *
 * Storage format on disk:
 *   - notes.vectors.bin  — raw Float32 vectors, concatenated, no header
 *   - notes.meta.json    — dimension, model name, build timestamp, and the
 *                          vectorId -> {chunkId, noteId} mapping (vectorId
 *                          is just the row index into the .bin file)
 */

import fs from 'fs';
import path from 'path';
import { config } from '../config';
import type { FaissIndexMetadata, IndexedVector } from '../types';

const VECTORS_FILENAME = 'notes.vectors.bin';
const META_FILENAME = 'notes.meta.json';

function vectorsPath(): string {
  return path.join(config.faissIndexDir, VECTORS_FILENAME);
}

function metaPath(): string {
  return path.join(config.faissIndexDir, META_FILENAME);
}

export function ensureIndexDir(): void {
  fs.mkdirSync(config.faissIndexDir, { recursive: true });
}

export interface BuildableVector {
  chunkId: string;
  noteId: string;
  embedding: number[];
}

/** Build a fresh flat index from scratch and persist it + its metadata sidecar. */
export function buildAndSaveIndex(vectors: BuildableVector[], model: string): void {
  if (vectors.length === 0) {
    throw new Error('Cannot build an index with zero vectors.');
  }

  ensureIndexDir();
  const dimension = vectors[0].embedding.length;

  const flat = new Float32Array(vectors.length * dimension);
  vectors.forEach((v, i) => {
    if (v.embedding.length !== dimension) {
      throw new Error(
        `Embedding dimension mismatch at vector ${i}: expected ${dimension}, got ${v.embedding.length}`
      );
    }
    flat.set(v.embedding, i * dimension);
  });

  fs.writeFileSync(vectorsPath(), Buffer.from(flat.buffer));

  const meta: FaissIndexMetadata = {
    dimension,
    model,
    builtAt: new Date().toISOString(),
    vectors: vectors.map((v, i): IndexedVector => ({
      vectorId: i,
      chunkId: v.chunkId,
      noteId: v.noteId,
    })),
  };
  fs.writeFileSync(metaPath(), JSON.stringify(meta, null, 2));

  // Bust any in-memory cache so the next search picks up the new index.
  cachedVectors = null;
  cachedMeta = null;
}

export function indexExists(): boolean {
  return fs.existsSync(vectorsPath()) && fs.existsSync(metaPath());
}

export function loadIndexMetadata(): FaissIndexMetadata {
  if (!fs.existsSync(metaPath())) {
    throw new Error(
      `No index metadata found at ${metaPath()}. Run "npm run index:build --workspace=server" first.`
    );
  }
  return JSON.parse(fs.readFileSync(metaPath(), 'utf-8'));
}

let cachedVectors: Float32Array | null = null;
let cachedMeta: FaissIndexMetadata | null = null;

function getLoaded(): { vectors: Float32Array; meta: FaissIndexMetadata } {
  if (!fs.existsSync(vectorsPath())) {
    throw new Error(
      `No vector index found at ${vectorsPath()}. Run "npm run index:build --workspace=server" first.`
    );
  }
  if (!cachedVectors || !cachedMeta) {
    const meta = loadIndexMetadata();
    const buffer = fs.readFileSync(vectorsPath());
    const vectors = new Float32Array(
      buffer.buffer,
      buffer.byteOffset,
      buffer.byteLength / Float32Array.BYTES_PER_ELEMENT
    );
    cachedVectors = vectors;
    cachedMeta = meta;
  }
  return { vectors: cachedVectors, meta: cachedMeta };
}

/** Force a reload on next search — call after rebuilding the index in the same process. */
export function invalidateIndexCache(): void {
  cachedVectors = null;
  cachedMeta = null;
}

export interface VectorSearchResult {
  chunkId: string;
  noteId: string;
  /** Squared L2 distance, lower = more similar. Converted to a 0-1 similarity score by the caller. */
  distance: number;
}

/** Exact brute-force k-nearest-neighbor search over squared L2 distance. */
export function searchIndex(queryEmbedding: number[], topK: number): VectorSearchResult[] {
  const { vectors, meta } = getLoaded();
  const dim = meta.dimension;

  if (queryEmbedding.length !== dim) {
    throw new Error(
      `Query embedding dimension (${queryEmbedding.length}) does not match index dimension (${dim}). Did the embedding model change without rebuilding the index?`
    );
  }

  const numVectors = meta.vectors.length;
  const k = Math.min(topK, numVectors);

  // Min-heap-free approach: since k is small relative to corpus size for a
  // personal notes collection, a simple "track top-k in a sorted array" scan
  // is plenty fast and far simpler than a real heap.
  const best: Array<{ vectorId: number; distance: number }> = [];

  for (let v = 0; v < numVectors; v++) {
    const offset = v * dim;
    let sumSq = 0;
    for (let d = 0; d < dim; d++) {
      const diff = queryEmbedding[d] - vectors[offset + d];
      sumSq += diff * diff;
    }

    if (best.length < k) {
      best.push({ vectorId: v, distance: sumSq });
      if (best.length === k) best.sort((a, b) => a.distance - b.distance);
    } else if (sumSq < best[k - 1].distance) {
      best[k - 1] = { vectorId: v, distance: sumSq };
      best.sort((a, b) => a.distance - b.distance);
    }
  }

  const byVectorId = new Map(meta.vectors.map((mv) => [mv.vectorId, mv]));

  return best.map(({ vectorId, distance }) => {
    const entry = byVectorId.get(vectorId);
    if (!entry) {
      throw new Error(`Index returned unknown vector id ${vectorId}`);
    }
    return { chunkId: entry.chunkId, noteId: entry.noteId, distance };
  });
}

/** Convert squared L2 distance to an intuitive 0-1 similarity score for display/ranking. */
export function distanceToSimilarity(distance: number): number {
  return 1 / (1 + distance);
}
