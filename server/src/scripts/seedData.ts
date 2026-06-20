export interface SeedNote {
  title: string;
  content: string;
  tags: string[];
}

export const seedNotes: SeedNote[] = [
  {
    title: 'Project Phoenix — Architecture Decisions',
    tags: ['work', 'engineering', 'phoenix'],
    content: `Project Phoenix is the internal codename for the rebuild of our billing pipeline.

We decided to go with an event-sourced architecture instead of the current CRUD-on-Postgres model. The main driver was auditability: finance needs to be able to reconstruct the exact state of any invoice at any point in time, and event sourcing gives us that for free since the event log is the source of truth.

Events are published to Kafka and consumed by three services: the invoice projector (builds read models in Postgres), the ledger service (double-entry bookkeeping), and the notification service (sends emails/webhooks on state changes).

We considered using a managed event store like EventStoreDB but decided against it. The team has deep Kafka operational experience already, and introducing a new piece of infrastructure for this would slow down the migration. We can revisit this in 12-18 months if Kafka becomes a bottleneck.

One open question: how do we handle schema evolution for events that are years old? Current plan is to version event schemas explicitly (e.g. InvoiceCreated.v1, InvoiceCreated.v2) and write upcasters that transform old versions into the current shape at read time.

Target migration date for the first billing customer cohort is Q3.`,
  },
  {
    title: 'Project Phoenix — Rollout Plan',
    tags: ['work', 'engineering', 'phoenix'],
    content: `Rollout for Phoenix will happen in three phases to limit blast radius.

Phase 1 (shadow mode): the new pipeline runs in parallel with the old one for all customers, but only the old pipeline's output is actually used. We diff the outputs nightly and file bugs for any discrepancy. Target: 4 weeks, zero customer-facing changes.

Phase 2 (opt-in beta): a small set of friendly enterprise customers (starting with Acme Corp and Globex) get switched to the new pipeline as the source of truth, with the old pipeline kept as a fallback we can flip back to instantly via a feature flag. Target: 6 weeks.

Phase 3 (full migration): all remaining customers migrated in waves of ~10% per week, sorted by account size (smallest first). Old pipeline is decommissioned 30 days after the last wave completes successfully.

Rollback criteria for any phase: more than 0.1% of invoices in a given day show a discrepancy greater than $1, or any P1 incident traced to the new pipeline. If triggered, we flip the feature flag back to the old pipeline for the affected customer segment and investigate before resuming.

We are NOT migrating usage-based billing customers in this rollout — that's a separate project (Phoenix-UB) planned for next year.`,
  },
  {
    title: 'Book Notes: Thinking in Systems by Donella Meadows',
    tags: ['reading', 'systems-thinking'],
    content: `Core idea: a system is more than the sum of its parts — it's defined by the relationships and feedback loops between the parts, not just the parts themselves. Changing a part without understanding the loops it's embedded in often produces unintended consequences.

Leverage points (places to intervene in a system, roughly from least to most powerful):
1. Constants, parameters, numbers (subsidies, taxes) — least effective, this is where most policy debates happen
2. The sizes of buffers and stocks relative to flows
3. Structure of material stocks and flows
4. Length of delays relative to rate of system change
5. Strength of negative feedback loops
6. Gain around driving positive feedback loops
7. Structure of information flows (who does and doesn't have access to what information)
8. Rules of the system (incentives, punishments, constraints)
9. Power to add, change, or self-organize system structure
10. Goals of the system
11. Mindset/paradigm the system arises from — most effective, also hardest to shift

Meadows' point about "shifting the burden to the intervenor": when you intervene to fix a problem, the system can become dependent on continued intervention rather than developing its own capacity to self-correct. Example: pesticides killing off natural predators, requiring ever more pesticide.

Personally this reframed how I think about org design at work — a lot of the "people problems" we have are actually structural/incentive problems wearing a person costume. Worth revisiting the leverage points list when thinking about Phoenix's rollout incentive structure too (e.g. are we incentivizing the right behavior from the customer success team during the beta phase?).`,
  },
  {
    title: 'Marathon Training — Week 8 Notes',
    tags: ['fitness', 'running', 'personal'],
    content: `8 weeks into the 16-week plan for the fall marathon. Current weekly mileage is around 38 miles, splitting into one long run, one tempo run, two easy runs, and one rest day plus light cross-training.

Long run this week was 16 miles at an easy pace (9:45/mile), felt genuinely good the whole way — first time this cycle the long run hasn't felt like a grind in the last 3 miles. Nutrition during the run: one gel at mile 6, one at mile 11, water every ~2 miles. This combination seems to be working, no GI issues.

Tempo run was 6 miles total: 2 mile warm-up, 3 miles at tempo pace (7:50/mile target), 1 mile cool-down. Hit 7:55, 7:48, 7:52 for the tempo miles — close enough to target, slightly positive split on the last mile which probably means I should ease into the pace more gradually next time rather than going straight to target pace.

Niggle to watch: slight tightness in the left IT band after the long run, nothing that affected the run itself but noticeable walking down stairs the next day. Adding IT band-specific foam rolling and adding single-leg glute bridges to the strength routine as a precaution.

Race goal: sub-3:45. Current fitness based on tempo pace suggests that's realistic if the taper goes well and I don't pick up an injury in the next 8 weeks.`,
  },
  {
    title: 'Recipe: Weeknight Miso Butter Salmon',
    tags: ['cooking', 'recipes'],
    content: `A fast, reliable weeknight dinner that consistently turns out well even when I'm tired and rushing.

Ingredients (for 2): 2 salmon fillets, 2 tbsp white miso paste, 2 tbsp softened butter, 1 tbsp honey, 1 tsp rice vinegar, 1 clove garlic minced, scallions for garnish.

Mix the miso, butter, honey, vinegar, and garlic into a paste. Pat the salmon dry, season lightly with salt (the miso brings plenty of saltiness so go easy), and spread the miso butter generously over the top of each fillet.

Broil on high for 7-9 minutes depending on thickness — the top should be caramelized and slightly charred at the edges, that's the flavor you want, don't pull it too early just because it looks dark. Internal temp should hit about 125°F for medium, residual heat brings it the rest of the way.

Serve over rice with the pan juices drizzled on top, garnish with sliced scallions. Steamed bok choy or broccolini on the side rounds it out.

Variation: swap miso butter for a gochujang butter (gochujang, butter, honey, soy sauce, garlic) for a spicier version — equally good, slightly different vibe, still broils the same way.`,
  },
  {
    title: 'Notes from 1:1 with Manager — Career Growth',
    tags: ['work', 'career'],
    content: `Talked through what "ready for senior" looks like on our team. Manager's framing: it's less about raw technical skill (I'm already there on that axis) and more about scope of ownership and ability to drive ambiguous problems to resolution without close guidance.

Concretely, the gap areas identified:
- Cross-team influence: I tend to solve problems within my own team's boundaries well, but haven't yet driven an initiative that required getting buy-in from 2-3 other teams with competing priorities. Phoenix could be a good vehicle for this since it touches billing, finance, and notifications teams.
- Mentorship: I should be more proactive about pairing with the two new hires rather than waiting for them to ask. Manager suggested a standing weekly pairing slot rather than ad hoc.
- Writing: technical RFCs are good but tend to be very implementation-focused. Senior-level RFCs should spend more time on the "why" and the alternatives considered/rejected, even when the answer feels obvious to me — it's not obvious to the reader.

Agreed next steps: take point on the cross-team coordination piece of the Phoenix rollout (the rollback criteria and comms plan specifically), set up the weekly pairing slot starting next Monday, and revisit this conversation in Q3 ahead of the promo cycle.

Manager also mentioned compensation bands will be revisited company-wide after the Q2 board meeting — nothing actionable yet, just a heads up so it's not a surprise later.`,
  },
  {
    title: 'Apartment Hunting Notes',
    tags: ['personal', 'housing'],
    content: `Comparing the three places we toured this week before the lease decision deadline on Friday.

Unit A (Maple St): $2,150/mo, 1 bed 1 bath, 720 sqft, in-unit laundry, no dishwasher. 12 min walk to the train. Landlord seemed straightforward, building is older (1960s) but well-maintained. Biggest plus: real in-unit laundry. Biggest minus: kitchen is small and the layout wastes space in the living room with an awkward support column.

Unit B (Riverside Ave): $2,400/mo, 1 bed 1 bath, 680 sqft, building has a shared laundry room and a small gym. 4 min walk to the train. Newer building (2015), nicer finishes, dishwasher included. Biggest plus: location and building amenities. Biggest minus: $250/mo more and smaller than Unit A, plus shared laundry is a real downgrade in day-to-day convenience.

Unit C (Oak Park Rd): $1,950/mo, 1 bed 1 bath, 750 sqft, in-unit laundry AND dishwasher, but 22 min walk to the train (or a $60/mo bus pass). Largest and cheapest option, older building (1970s), some visible wear in the hallways but the unit itself was recently renovated.

Leaning toward Unit C — the commute is the only real downside and a bus pass mostly solves it, while saving $200-450/month and getting both laundry and dishwasher is a meaningfully better day-to-day living situation. Need to confirm the renovation includes the bathroom, not just the kitchen, before signing.`,
  },
  {
    title: 'Phoenix Post-Mortem — Shadow Mode Discrepancies',
    tags: ['work', 'engineering', 'phoenix'],
    content: `Summary of the discrepancy bugs found during Phoenix's shadow mode phase (weeks 1-4), now that we're wrapping up and preparing for the Phase 2 beta.

Total discrepancies found: 47 across ~4 weeks of shadow traffic. Of these, 41 were timing-related (the new pipeline processes events slightly faster, so a nightly diff run sometimes caught the new pipeline ahead of the old one rather than a real data bug) and were resolved by aligning the diff job to run against a stable snapshot rather than live state.

The remaining 6 were real bugs:
- 3 were rounding differences in tax calculation for sub-cent amounts, caused by the new ledger service using banker's rounding while the old CRUD model used standard rounding. Fixed by standardizing on banker's rounding in both, since it's the more correct approach for financial calculations.
- 2 were caused by a race condition in the invoice projector when two events for the same invoice arrived in the same Kafka batch — occasionally processed out of order. Fixed by adding a sequence number check that defers out-of-order events back onto the queue.
- 1 was a genuine data quality issue in the old system that Phoenix correctly did NOT reproduce (a legacy customer had a manually-edited invoice that bypassed normal validation back in 2019). We flagged this to finance rather than "fixing" Phoenix to match the old bug.

Given the bug rate stabilized at zero new discrepancies for the last 6 days of shadow mode, we're greenlighting Phase 2 (Acme Corp and Globex beta) for next week as planned.`,
  },
];
