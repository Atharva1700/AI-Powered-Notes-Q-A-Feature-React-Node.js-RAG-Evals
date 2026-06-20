import type { Citation } from '../types';

interface Props {
  citation: Citation;
  index: number;
}

export function CitationCard({ citation, index }: Props) {
  return (
    <div className="citation-card">
      <div className="citation-card__header">
        <span className="citation-card__index">{index + 1}</span>
        <span className="citation-card__title">{citation.noteTitle}</span>
        <span className="citation-card__score" title="Retrieval similarity score">
          {citation.score.toFixed(2)}
        </span>
      </div>
      <p className="citation-card__snippet">{citation.snippet}</p>
    </div>
  );
}
