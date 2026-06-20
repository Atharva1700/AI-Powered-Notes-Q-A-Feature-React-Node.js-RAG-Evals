/**
 * Core domain types shared across the server.
 * Mirrors (loosely) the Postgres schema defined in src/db/migrations.
 */

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface NoteChunk {
  id: string;
  noteId: string;
  chunkIndex: number;
  content: string;
  tokenCount: number;
}

/** A chunk plus its retrieval score and parent note metadata, as returned by the retriever. */
export interface RetrievedChunk extends NoteChunk {
  score: number;
  noteTitle: string;
  noteTags: string[];
}

export interface Citation {
  noteId: string;
  noteTitle: string;
  chunkId: string;
  snippet: string;
  score: number;
}

export interface AskRequest {
  question: string;
  /** Optional: restrict retrieval to notes with these tags */
  tagFilter?: string[];
  topK?: number;
}

export interface AskResponse {
  answer: string;
  citations: Citation[];
  retrievedChunkCount: number;
  /** Wall-clock time spent in retrieval, in ms — useful for debugging/demo purposes */
  retrievalMs: number;
  /** Wall-clock time spent generating the answer, in ms */
  generationMs: number;
}

export interface IndexedVector {
  vectorId: number; // position in the FAISS index
  chunkId: string;
  noteId: string;
}

export interface FaissIndexMetadata {
  dimension: number;
  model: string;
  builtAt: string;
  vectors: IndexedVector[];
}
