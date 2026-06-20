import { useEffect, useRef, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatBubble } from './components/ChatBubble';
import { ChatInput } from './components/ChatInput';
import { EmptyState } from './components/EmptyState';
import { TypingIndicator } from './components/TypingIndicator';
import { useChat } from './hooks/useChat';
import { fetchHealth, fetchNotes } from './api/client';
import type { Note } from './types';
import './styles/app.css';

type IndexStatus = 'loading' | 'ready' | 'missing' | 'error';

export default function App() {
  const { messages, isAsking, ask, clear } = useChat();
  const [notes, setNotes] = useState<Note[]>([]);
  const [indexStatus, setIndexStatus] = useState<IndexStatus>('loading');
  const [vectorCount, setVectorCount] = useState<number | undefined>();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchNotes()
      .then(setNotes)
      .catch(() => setNotes([]));

    fetchHealth()
      .then((health) => {
        setIndexStatus(health.index.exists ? 'ready' : 'missing');
        setVectorCount(health.index.vectorCount);
      })
      .catch(() => setIndexStatus('error'));
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isAsking]);

  return (
    <div className="app-shell">
      <Sidebar
        notes={notes}
        indexStatus={indexStatus}
        vectorCount={vectorCount}
        onClear={clear}
        hasMessages={messages.length > 0}
      />

      <main className="chat-pane">
        <div className="chat-pane__scroll" ref={scrollRef}>
          {messages.length === 0 ? (
            <EmptyState onPick={(q) => ask(q)} />
          ) : (
            <div className="chat-pane__messages">
              {messages.map((m) => (
                <ChatBubble key={m.id} message={m} />
              ))}
              {isAsking && <TypingIndicator />}
            </div>
          )}
        </div>

        <div className="chat-pane__input-dock">
          <ChatInput onSend={(q) => ask(q)} disabled={isAsking} />
          {indexStatus === 'missing' && (
            <p className="chat-pane__hint">
              No search index found yet — run <code>npm run db:seed</code> then{' '}
              <code>npm run index:build</code> in the server workspace.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
