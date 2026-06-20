export interface Citation {
  noteId: string;
  noteTitle: string;
  chunkId: string;
  snippet: string;
  score: number;
}

export interface AskResponse {
  answer: string;
  citations: Citation[];
  retrievedChunkCount: number;
  retrievalMs: number;
  generationMs: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
  meta?: { retrievalMs: number; generationMs: number; retrievedChunkCount: number };
  isError?: boolean;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}
