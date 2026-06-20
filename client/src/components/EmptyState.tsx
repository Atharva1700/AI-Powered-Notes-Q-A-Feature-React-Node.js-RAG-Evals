interface Props {
  onPick: (question: string) => void;
}

const SAMPLE_PROMPTS = [
  'Why did we choose event sourcing for Project Phoenix?',
  'What are the rollback criteria during the Phoenix rollout?',
  'Summarize my week 8 marathon training notes',
  'Which apartment did I end up favoring, and why?',
];

export function EmptyState({ onPick }: Props) {
  return (
    <div className="empty-state">
      <div className="empty-state__mark">¶</div>
      <h1 className="empty-state__title">Ask your notes anything</h1>
      <p className="empty-state__subtitle">
        Answers are grounded only in what you've written — every claim links back to the
        note it came from.
      </p>
      <div className="empty-state__prompts">
        {SAMPLE_PROMPTS.map((p) => (
          <button key={p} className="prompt-chip" onClick={() => onPick(p)}>
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}
