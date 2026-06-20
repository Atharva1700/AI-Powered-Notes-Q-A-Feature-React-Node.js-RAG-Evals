import { useCallback, useState } from 'react';
import { askQuestion, ApiError } from '../api/client';
import type { ChatMessage } from '../types';

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isAsking, setIsAsking] = useState(false);

  const ask = useCallback(async (question: string, tagFilter?: string[]) => {
    const trimmed = question.trim();
    if (!trimmed) return;

    const userMessage: ChatMessage = { id: makeId(), role: 'user', content: trimmed };
    setMessages((prev) => [...prev, userMessage]);
    setIsAsking(true);

    try {
      const result = await askQuestion(trimmed, tagFilter);
      const assistantMessage: ChatMessage = {
        id: makeId(),
        role: 'assistant',
        content: result.answer,
        citations: result.citations,
        meta: {
          retrievalMs: result.retrievalMs,
          generationMs: result.generationMs,
          retrievedChunkCount: result.retrievedChunkCount,
        },
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Something went wrong reaching the server. Is the backend running?';
      setMessages((prev) => [
        ...prev,
        { id: makeId(), role: 'assistant', content: message, isError: true },
      ]);
    } finally {
      setIsAsking(false);
    }
  }, []);

  const clear = useCallback(() => setMessages([]), []);

  return { messages, isAsking, ask, clear };
}
