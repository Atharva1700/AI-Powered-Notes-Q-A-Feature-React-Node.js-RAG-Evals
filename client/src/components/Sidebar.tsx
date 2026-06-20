import type { Note } from '../types';

interface Props {
  notes: Note[];
  indexStatus: 'loading' | 'ready' | 'missing' | 'error';
  vectorCount?: number;
  onClear: () => void;
  hasMessages: boolean;
}

export function Sidebar({ notes, indexStatus, vectorCount, onClear, hasMessages }: Props) {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__brand-mark">¶</span>
        <span className="sidebar__brand-name">Notes Q&A</span>
      </div>

      <div className="sidebar__status">
        <span className={`status-dot status-dot--${indexStatus}`} />
        {indexStatus === 'ready' && `${vectorCount ?? 0} chunks indexed`}
        {indexStatus === 'loading' && 'Checking index…'}
        {indexStatus === 'missing' && 'Index not built yet'}
        {indexStatus === 'error' && 'Cannot reach server'}
      </div>

      <button className="sidebar__new-chat" onClick={onClear} disabled={!hasMessages}>
        + New question
      </button>

      <div className="sidebar__section-label">Your notes ({notes.length})</div>
      <div className="sidebar__notes">
        {notes.map((note) => (
          <div key={note.id} className="sidebar-note">
            <div className="sidebar-note__title">{note.title}</div>
            <div className="sidebar-note__tags">
              {note.tags.slice(0, 3).map((t) => (
                <span key={t} className="sidebar-note__tag">
                  {t}
                </span>
              ))}
            </div>
          </div>
        ))}
        {notes.length === 0 && <div className="sidebar__empty">No notes yet — run the seed script.</div>}
      </div>
    </aside>
  );
}
