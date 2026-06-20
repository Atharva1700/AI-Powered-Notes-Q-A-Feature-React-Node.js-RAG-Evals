import type { AskResponse, Note } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      // ignore parse failure, use default message
    }
    throw new ApiError(message, res.status);
  }
  return res.json() as Promise<T>;
}

export async function askQuestion(question: string, tagFilter?: string[]): Promise<AskResponse> {
  const res = await fetch(`${API_BASE}/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, tagFilter }),
  });
  return handleResponse<AskResponse>(res);
}

export async function fetchNotes(): Promise<Note[]> {
  const res = await fetch(`${API_BASE}/notes`);
  const data = await handleResponse<{ notes: Note[] }>(res);
  return data.notes;
}

export async function fetchHealth(): Promise<{
  status: string;
  index: { exists: boolean; vectorCount?: number; model?: string };
}> {
  const res = await fetch(`${API_BASE}/health`);
  return handleResponse(res);
}
