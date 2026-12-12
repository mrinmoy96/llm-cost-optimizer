# Build Log

Entries must reflect work actually completed. Update the hours field with the real time spent; do not estimate or backfill hours to make the log look fuller.

## Day 1 — 2026-12-12
**Hours worked:** [record actual hours]
**Shipped today:** Created the React + Vite + TypeScript + Tailwind foundation; added ESLint, Vitest scripts, GitHub Actions CI for lint/type-check/tests/build, and initial pricing/model-tier research documents.
**Learned:** Provider pricing modifiers are not interchangeable. Cache writes, cache reads, batch eligibility, and provider-specific peak/off-peak rates must be modeled separately. A model's low price does not establish that it meets a workload's quality requirement.
**Stuck on:** Some providers expose multiple pricing modes or rapidly changing model IDs. DeepSeek's current public pricing documentation and model announcements need to be reconciled before adding it to a production price catalog; the current catalog records only the currently documented Flash endpoint and flags the tier gap.
**Tomorrow:** Implement the typed workload and price types, then build the deterministic cost engine in the required sequence. Add tests for baseline costs, model downgrade, cache, batch, routing, and no double-counting.

> Git note: create a real commit locally after reviewing this scaffold. The generated archive cannot create a commit in your GitHub repository or truthfully record your Git identity. Keep commits on at least five distinct calendar days as required by the assignment.
