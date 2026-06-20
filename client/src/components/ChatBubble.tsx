import { useState } from 'react';
import type { ChatMessage } from '../types';
import { CitationCard } from './CitationCard';

interface Props {
  message: ChatMessage;
}

export function ChatBubble({ message }: Props) {
  const [showSources, setShowSources] = useState(false);
  const isUser = message.role === 'user';

  return (
    <div className={`bubble-row ${isUser ? 'bubble-row--user' : 'bubble-row--assistant'}`}>
      <div className={`bubble ${isUser ? 'bubble--user' : 'bubble--assistant'} ${message.isError ? 'bubble--error' : ''}`}>
        <p className="bubble__text">{message.content}</p>

        {!isUser && message.citations && message.citations.length > 0 && (
          <div className="bubble__sources">
            <button
              className="sources-toggle"
              onClick={() => setShowSources((v) => !v)}
              aria-expanded={showSources}
            >
              <span className="sources-toggle__dot" />
              {message.citations.length} source{message.citations.length === 1 ? '' : 's'}
              <span className="sources-toggle__chevron">{showSources ? '–' : '+'}</span>
            </button>

            {showSources && (
              <div className="sources-list">
                {message.citations.map((c, i) => (
                  <CitationCard key={c.chunkId} citation={c} index={i} />
                ))}
              </div>
            )}
          </div>
        )}

        {!isUser && message.meta && !message.isError && (
          <div className="bubble__meta">
            retrieved {message.meta.retrievedChunkCount} chunk
            {message.meta.retrievedChunkCount === 1 ? '' : 's'} in {message.meta.retrievalMs}ms ·
            generated in {message.meta.generationMs}ms
          </div>
        )}
      </div>
    </div>
  );
}
