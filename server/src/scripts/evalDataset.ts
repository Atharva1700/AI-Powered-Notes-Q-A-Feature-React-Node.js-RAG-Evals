/**
 * Evaluation set for the Notes Q&A RAG pipeline.
 *
 * 50 question/ground-truth pairs spanning every seed note, covering:
 *  - single-fact lookups ("what's the salmon broil time?")
 *  - multi-sentence synthesis within one note ("summarize the rollout plan")
 *  - cross-note synthesis (questions whose answer pulls from 2 notes)
 *  - "not in notes" questions (the answer should be a refusal, not a guess) —
 *    these specifically test whether the model hallucinates when retrieval
 *    comes back empty or irrelevant.
 *
 * `expectedNoteTitles` records which note(s) SHOULD be retrieved for this
 * question — used to compute retrieval precision/recall independent of
 * whether the generated answer was good, so we can tell "bad retrieval"
 * apart from "bad generation" bugs.
 */

export interface EvalCase {
  id: string;
  question: string;
  groundTruth: string;
  expectedNoteTitles: string[];
  category: 'single-fact' | 'synthesis' | 'cross-note' | 'unanswerable';
}

export const evalSet: EvalCase[] = [
  // --- Project Phoenix — Architecture Decisions ---
  {
    id: 'q01',
    question: 'Why did we choose event sourcing for Project Phoenix instead of the current CRUD model?',
    groundTruth:
      'Event sourcing was chosen mainly for auditability — finance needs to reconstruct the exact state of any invoice at any point in time, and an event log provides that as the source of truth.',
    expectedNoteTitles: ['Project Phoenix — Architecture Decisions'],
    category: 'single-fact',
  },
  {
    id: 'q02',
    question: 'What three services consume events from Kafka in Phoenix?',
    groundTruth:
      'The invoice projector (builds read models in Postgres), the ledger service (double-entry bookkeeping), and the notification service (sends emails/webhooks on state changes).',
    expectedNoteTitles: ['Project Phoenix — Architecture Decisions'],
    category: 'single-fact',
  },
  {
    id: 'q03',
    question: 'Why did the team decide against using EventStoreDB for Phoenix?',
    groundTruth:
      'The team already had deep operational experience with Kafka, and introducing a new piece of infrastructure would slow down the migration. They may revisit it in 12-18 months if Kafka becomes a bottleneck.',
    expectedNoteTitles: ['Project Phoenix — Architecture Decisions'],
    category: 'single-fact',
  },
  {
    id: 'q04',
    question: 'How is event schema evolution planned to be handled in Phoenix?',
    groundTruth:
      'Event schemas will be versioned explicitly (e.g. InvoiceCreated.v1, InvoiceCreated.v2), with upcasters written to transform old versions into the current shape at read time.',
    expectedNoteTitles: ['Project Phoenix — Architecture Decisions'],
    category: 'single-fact',
  },
  {
    id: 'q05',
    question: 'What is the target quarter for migrating the first billing customer cohort to Phoenix?',
    groundTruth: 'Q3.',
    expectedNoteTitles: ['Project Phoenix — Architecture Decisions'],
    category: 'single-fact',
  },

  // --- Project Phoenix — Rollout Plan ---
  {
    id: 'q06',
    question: 'What happens during Phase 1 (shadow mode) of the Phoenix rollout?',
    groundTruth:
      'The new pipeline runs in parallel with the old one for all customers, but only the old pipeline output is used. Outputs are diffed nightly and discrepancies are filed as bugs. Target duration is 4 weeks with zero customer-facing changes.',
    expectedNoteTitles: ['Project Phoenix — Rollout Plan'],
    category: 'single-fact',
  },
  {
    id: 'q07',
    question: 'Which customers are part of the Phase 2 beta for Phoenix?',
    groundTruth: 'Acme Corp and Globex.',
    expectedNoteTitles: ['Project Phoenix — Rollout Plan'],
    category: 'single-fact',
  },
  {
    id: 'q08',
    question: 'What are the rollback criteria during the Phoenix rollout?',
    groundTruth:
      'Rollback is triggered if more than 0.1% of invoices in a given day show a discrepancy greater than $1, or if any P1 incident is traced to the new pipeline. The feature flag is flipped back to the old pipeline for the affected segment.',
    expectedNoteTitles: ['Project Phoenix — Rollout Plan'],
    category: 'single-fact',
  },
  {
    id: 'q09',
    question: 'Is usage-based billing included in the current Phoenix rollout?',
    groundTruth:
      'No, usage-based billing customers are explicitly excluded from this rollout — that is planned as a separate project called Phoenix-UB for the following year.',
    expectedNoteTitles: ['Project Phoenix — Rollout Plan'],
    category: 'single-fact',
  },
  {
    id: 'q10',
    question: 'How are customers ordered during Phase 3 of the Phoenix migration?',
    groundTruth: 'Customers are migrated in waves of about 10% per week, sorted by account size, smallest first.',
    expectedNoteTitles: ['Project Phoenix — Rollout Plan'],
    category: 'single-fact',
  },

  // --- Thinking in Systems book notes ---
  {
    id: 'q11',
    question: 'According to Donella Meadows, what defines a system beyond just its parts?',
    groundTruth:
      'A system is defined by the relationships and feedback loops between its parts, not just the parts themselves — changing a part without understanding those loops can produce unintended consequences.',
    expectedNoteTitles: ['Book Notes: Thinking in Systems by Donella Meadows'],
    category: 'single-fact',
  },
  {
    id: 'q12',
    question: 'What is the least effective leverage point for intervening in a system, per the leverage points list?',
    groundTruth:
      'Constants, parameters, and numbers (like subsidies or taxes) are the least effective leverage point — this is where most policy debates happen even though it has limited impact.',
    expectedNoteTitles: ['Book Notes: Thinking in Systems by Donella Meadows'],
    category: 'single-fact',
  },
  {
    id: 'q13',
    question: 'What is the most powerful but hardest-to-shift leverage point according to the notes?',
    groundTruth: 'The mindset or paradigm the system arises from.',
    expectedNoteTitles: ['Book Notes: Thinking in Systems by Donella Meadows'],
    category: 'single-fact',
  },
  {
    id: 'q14',
    question: 'What does "shifting the burden to the intervenor" mean, and what example illustrates it?',
    groundTruth:
      'It describes how a system can become dependent on continued external intervention rather than developing its own self-correcting capacity. The example given is pesticides killing off natural predators, which then requires ever more pesticide use.',
    expectedNoteTitles: ['Book Notes: Thinking in Systems by Donella Meadows'],
    category: 'single-fact',
  },
  {
    id: 'q15',
    question: 'How did the systems thinking book change how the note-taker thinks about org design at work?',
    groundTruth:
      'It reframed many "people problems" at work as actually being structural or incentive problems in disguise, and made them want to revisit the leverage points list when thinking about incentive structures, such as in the Phoenix rollout.',
    expectedNoteTitles: ['Book Notes: Thinking in Systems by Donella Meadows'],
    category: 'synthesis',
  },

  // --- Marathon training ---
  {
    id: 'q16',
    question: 'What was the long run distance and pace in week 8 of marathon training?',
    groundTruth: '16 miles at an easy pace of about 9:45 per mile.',
    expectedNoteTitles: ['Marathon Training — Week 8 Notes'],
    category: 'single-fact',
  },
  {
    id: 'q17',
    question: 'What nutrition strategy was used during the week 8 long run?',
    groundTruth: 'One energy gel at mile 6, another gel at mile 11, and water roughly every 2 miles, with no GI issues.',
    expectedNoteTitles: ['Marathon Training — Week 8 Notes'],
    category: 'single-fact',
  },
  {
    id: 'q18',
    question: 'What was the tempo run structure and target pace in week 8?',
    groundTruth:
      '6 miles total: a 2 mile warm-up, 3 miles at a 7:50/mile target tempo pace, and a 1 mile cool-down. Actual splits were 7:55, 7:48, and 7:52.',
    expectedNoteTitles: ['Marathon Training — Week 8 Notes'],
    category: 'single-fact',
  },
  {
    id: 'q19',
    question: 'What injury concern came up after the week 8 long run, and what was done about it?',
    groundTruth:
      'Slight tightness in the left IT band, noticeable when walking down stairs the next day. IT band-specific foam rolling and single-leg glute bridges were added to the strength routine as a precaution.',
    expectedNoteTitles: ['Marathon Training — Week 8 Notes'],
    category: 'single-fact',
  },
  {
    id: 'q20',
    question: "What is the marathon race goal time, and is it considered realistic?",
    groundTruth:
      'The goal is sub-3:45. Based on the week 8 tempo pace, that is considered realistic as long as the taper goes well and no injury occurs in the remaining 8 weeks.',
    expectedNoteTitles: ['Marathon Training — Week 8 Notes'],
    category: 'single-fact',
  },

  // --- Recipe ---
  {
    id: 'q21',
    question: 'What ingredients go into the miso butter for the salmon recipe?',
    groundTruth: 'White miso paste, softened butter, honey, rice vinegar, and minced garlic.',
    expectedNoteTitles: ['Recipe: Weeknight Miso Butter Salmon'],
    category: 'single-fact',
  },
  {
    id: 'q22',
    question: 'How long should the miso butter salmon be broiled, and what should it look like when done?',
    groundTruth:
      'Broil on high for 7-9 minutes depending on thickness. The top should be caramelized and slightly charred at the edges, and the internal temperature should be around 125°F for medium.',
    expectedNoteTitles: ['Recipe: Weeknight Miso Butter Salmon'],
    category: 'single-fact',
  },
  {
    id: 'q23',
    question: 'What variation on the miso butter salmon recipe is suggested for a spicier version?',
    groundTruth:
      'A gochujang butter made from gochujang, butter, honey, soy sauce, and garlic, prepared and broiled the same way as the miso version.',
    expectedNoteTitles: ['Recipe: Weeknight Miso Butter Salmon'],
    category: 'single-fact',
  },
  {
    id: 'q24',
    question: 'Should you season the salmon heavily with salt before adding the miso butter?',
    groundTruth:
      'No, only season lightly — the miso paste already brings plenty of saltiness, so going easy on additional salt is recommended.',
    expectedNoteTitles: ['Recipe: Weeknight Miso Butter Salmon'],
    category: 'single-fact',
  },
  {
    id: 'q25',
    question: 'What side dishes are suggested to go with the miso butter salmon?',
    groundTruth: 'Rice (with the pan juices drizzled on top) and steamed bok choy or broccolini.',
    expectedNoteTitles: ['Recipe: Weeknight Miso Butter Salmon'],
    category: 'single-fact',
  },

  // --- 1:1 / career notes ---
  {
    id: 'q26',
    question: "According to the manager's framing, what mainly separates a senior engineer from where the note-taker is now?",
    groundTruth:
      'Less about raw technical skill, which is already there, and more about scope of ownership and the ability to drive ambiguous problems to resolution without close guidance.',
    expectedNoteTitles: ['Notes from 1:1 with Manager — Career Growth'],
    category: 'single-fact',
  },
  {
    id: 'q27',
    question: 'What three gap areas were identified for reaching senior level?',
    groundTruth: 'Cross-team influence, mentorship of new hires, and writing more strategic (rather than purely implementation-focused) RFCs.',
    expectedNoteTitles: ['Notes from 1:1 with Manager — Career Growth'],
    category: 'single-fact',
  },
  {
    id: 'q28',
    question: 'What specific part of the Phoenix project was agreed as the next step for building cross-team influence?',
    groundTruth: 'Taking point on the cross-team coordination piece of the Phoenix rollout, specifically the rollback criteria and communications plan.',
    expectedNoteTitles: ['Notes from 1:1 with Manager — Career Growth', 'Project Phoenix — Rollout Plan'],
    category: 'cross-note',
  },
  {
    id: 'q29',
    question: 'What did the manager say about compensation bands?',
    groundTruth: 'Compensation bands will be revisited company-wide after the Q2 board meeting, though nothing is actionable yet.',
    expectedNoteTitles: ['Notes from 1:1 with Manager — Career Growth'],
    category: 'single-fact',
  },
  {
    id: 'q30',
    question: 'What feedback was given about the writing style of technical RFCs?',
    groundTruth:
      'RFCs tend to be very implementation-focused. Senior-level RFCs should spend more time explaining the "why" and the alternatives considered or rejected, even when the reasoning feels obvious to the writer.',
    expectedNoteTitles: ['Notes from 1:1 with Manager — Career Growth'],
    category: 'single-fact',
  },

  // --- Apartment hunting ---
  {
    id: 'q31',
    question: 'What is the rent and size of Unit A on Maple St?',
    groundTruth: '$2,150/month, 1 bed 1 bath, 720 square feet.',
    expectedNoteTitles: ['Apartment Hunting Notes'],
    category: 'single-fact',
  },
  {
    id: 'q32',
    question: 'Which apartment unit has the shortest commute to the train, and how long is it?',
    groundTruth: 'Unit B on Riverside Ave, with a 4 minute walk to the train.',
    expectedNoteTitles: ['Apartment Hunting Notes'],
    category: 'single-fact',
  },
  {
    id: 'q33',
    question: 'Which apartment unit was favored, and why?',
    groundTruth:
      'Unit C on Oak Park Rd was favored — it is the largest and cheapest option, and although the train commute is longer, a bus pass mostly solves that, while still saving $200-450/month and getting both in-unit laundry and a dishwasher.',
    expectedNoteTitles: ['Apartment Hunting Notes'],
    category: 'synthesis',
  },
  {
    id: 'q34',
    question: 'What open question remained before signing the lease for Unit C?',
    groundTruth: 'Whether the recent renovation included the bathroom, not just the kitchen.',
    expectedNoteTitles: ['Apartment Hunting Notes'],
    category: 'single-fact',
  },
  {
    id: 'q35',
    question: 'What downside does Unit B have compared to Unit A in terms of laundry?',
    groundTruth: 'Unit B only has a shared laundry room in the building, while Unit A has real in-unit laundry.',
    expectedNoteTitles: ['Apartment Hunting Notes'],
    category: 'single-fact',
  },

  // --- Phoenix post-mortem ---
  {
    id: 'q36',
    question: 'How many discrepancies were found during Phoenix shadow mode, and how many were real bugs?',
    groundTruth: '47 total discrepancies were found, of which 6 were real bugs (41 were timing artifacts from the diff job).',
    expectedNoteTitles: ['Phoenix Post-Mortem — Shadow Mode Discrepancies'],
    category: 'single-fact',
  },
  {
    id: 'q37',
    question: 'What caused the rounding discrepancies found during Phoenix shadow mode, and how were they fixed?',
    groundTruth:
      'The new ledger service used banker\'s rounding while the old CRUD model used standard rounding for sub-cent tax amounts. They were fixed by standardizing on banker\'s rounding in both systems, since it is the more correct approach for financial calculations.',
    expectedNoteTitles: ['Phoenix Post-Mortem — Shadow Mode Discrepancies'],
    category: 'single-fact',
  },
  {
    id: 'q38',
    question: 'What caused the race condition bugs found in the invoice projector?',
    groundTruth:
      'Two events for the same invoice occasionally arrived in the same Kafka batch and were processed out of order. It was fixed by adding a sequence number check that defers out-of-order events back onto the queue.',
    expectedNoteTitles: ['Phoenix Post-Mortem — Shadow Mode Discrepancies'],
    category: 'single-fact',
  },
  {
    id: 'q39',
    question: 'Was every discrepancy in shadow mode treated as a bug to fix in Phoenix?',
    groundTruth:
      'No — one discrepancy was a genuine data quality issue from a manually-edited invoice in the old system from 2019 that bypassed normal validation. Phoenix correctly did not reproduce that bug, and it was flagged to finance instead of being "fixed" in Phoenix.',
    expectedNoteTitles: ['Phoenix Post-Mortem — Shadow Mode Discrepancies'],
    category: 'single-fact',
  },
  {
    id: 'q40',
    question: 'Based on the shadow mode results, was Phase 2 of the Phoenix rollout greenlit, and what does Phase 2 involve?',
    groundTruth:
      'Yes — after the bug rate stabilized at zero new discrepancies for 6 days, Phase 2 was greenlit. Phase 2 is the opt-in beta with Acme Corp and Globex as the source of truth, with the old pipeline kept as an instant fallback.',
    expectedNoteTitles: ['Phoenix Post-Mortem — Shadow Mode Discrepancies', 'Project Phoenix — Rollout Plan'],
    category: 'cross-note',
  },

  // --- Cross-note synthesis ---
  {
    id: 'q41',
    question: 'How does the rollback feature flag mechanism described in the rollout plan relate to what actually happened in the shadow mode post-mortem?',
    groundTruth:
      'The rollout plan defines rollback criteria (>0.1% of invoices with >$1 discrepancy, or a P1 incident) that flips a feature flag back to the old pipeline. In practice, during shadow mode the discrepancy rate stayed well under that threshold and stabilized at zero for 6 days, so rollback was never triggered and Phase 2 was greenlit instead.',
    expectedNoteTitles: ['Project Phoenix — Rollout Plan', 'Phoenix Post-Mortem — Shadow Mode Discrepancies'],
    category: 'cross-note',
  },
  {
    id: 'q42',
    question: 'Is there a connection between the systems thinking book notes and the Phoenix project notes?',
    groundTruth:
      'Yes — the note-taker explicitly mentions wanting to revisit the leverage points list from Thinking in Systems when considering the incentive structure for the customer success team during the Phoenix beta phase.',
    expectedNoteTitles: ['Book Notes: Thinking in Systems by Donella Meadows', 'Project Phoenix — Rollout Plan'],
    category: 'cross-note',
  },
  {
    id: 'q43',
    question: 'What two personal/lifestyle topics (non-work) are covered in the notes, besides fitness?',
    groundTruth: 'Cooking (a miso butter salmon recipe) and apartment hunting.',
    expectedNoteTitles: ['Recipe: Weeknight Miso Butter Salmon', 'Apartment Hunting Notes'],
    category: 'cross-note',
  },

  // --- Unanswerable / out-of-scope (should trigger a "not in notes" style answer) ---
  {
    id: 'q44',
    question: 'What is the current stock price of the company mentioned in the notes?',
    groundTruth:
      'The notes do not contain any information about stock prices, so this question cannot be answered from the notes.',
    expectedNoteTitles: [],
    category: 'unanswerable',
  },
  {
    id: 'q45',
    question: 'What did the note-taker eat for breakfast on the day of the marathon race?',
    groundTruth:
      'The notes only cover week 8 training, not race day, and do not mention what was eaten for breakfast on race day.',
    expectedNoteTitles: [],
    category: 'unanswerable',
  },
  {
    id: 'q46',
    question: "What is the note-taker's manager's name?",
    groundTruth: "The notes refer to 'manager' generically and never give a specific name.",
    expectedNoteTitles: [],
    category: 'unanswerable',
  },
  {
    id: 'q47',
    question: 'How many bedrooms does Unit D have in the apartment hunting notes?',
    groundTruth: 'There is no Unit D in the notes — only Units A, B, and C are discussed.',
    expectedNoteTitles: [],
    category: 'unanswerable',
  },
  {
    id: 'q48',
    question: 'What programming language is Project Phoenix written in?',
    groundTruth: 'The notes describe architecture, infrastructure (Kafka, Postgres), and rollout strategy for Phoenix, but never mention a specific programming language.',
    expectedNoteTitles: [],
    category: 'unanswerable',
  },
  {
    id: 'q49',
    question: 'What brand of running shoes does the note-taker use for marathon training?',
    groundTruth: 'The marathon training notes describe mileage, pacing, and nutrition, but do not mention any shoe brand.',
    expectedNoteTitles: [],
    category: 'unanswerable',
  },
  {
    id: 'q50',
    question: 'What dessert recipe is included in the notes?',
    groundTruth: 'The notes only include a savory recipe (miso butter salmon) and its gochujang variation — no dessert recipe is present.',
    expectedNoteTitles: [],
    category: 'unanswerable',
  },
];
