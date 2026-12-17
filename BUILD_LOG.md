# Build Log

Entries must reflect work actually completed. Update the hours field with the real time spent; do not estimate or backfill hours to make the log look fuller.

## Day 1 — 2026-12-12
**Hours worked:** [record actual hours]
**Shipped today:** Created the React + Vite + TypeScript + Tailwind foundation; added ESLint, Vitest scripts, GitHub Actions CI for lint/type-check/tests/build, and initial pricing/model-tier research documents.
**Learned:** Provider pricing modifiers are not interchangeable. Cache writes, cache reads, batch eligibility, and provider-specific peak/off-peak rates must be modeled separately. A model's low price does not establish that it meets a workload's quality requirement.
**Stuck on:** Some providers expose multiple pricing modes or rapidly changing model IDs. DeepSeek's current public pricing documentation and model announcements need to be reconciled before adding it to a production price catalog; the current catalog records only the currently documented Flash endpoint and flags the tier gap.
**Tomorrow:** Implement the typed workload and price types, then build the deterministic cost engine in the required sequence. Add tests for baseline costs, model downgrade, cache, batch, routing, and no double-counting.

> Git note: create a real commit locally after reviewing this scaffold. The generated archive cannot create a commit in your GitHub repository or truthfully record your Git identity. Keep commits on at least five distinct calendar days as required by the assignment.

## Day 2 — 2026-12-13
**Hours worked:** [record actual hours]
**Shipped today:** Added typed workload and model-price contracts in `src/domain/types.ts`; added the provider model catalog and task-tier eligibility rules in `src/domain/modelCatalog.ts`; implemented the sequential deterministic cost engine in `src/domain/costEngine.ts`; added 11 Vitest cases in `src/domain/costEngine.test.ts`; documented test coverage and calculation assumptions in `TESTS.md`.
**Learned:** Optimization levers must be calculated against the remaining cost after the previous stage. Caching applies only to repeated input prefixes, batch only to non-urgent traffic, and Groq's batch policy does not stack with caching. Routing is limited to the assignment's must-stay-frontier case.
**Stuck on:** Provider caching policies include write charges, cache windows, and storage fees that are not fully represented in the initial price snapshot. The engine makes explicit estimates and lists those limitations instead of implying invoice-level precision.
**Tomorrow:** Build the serverless natural-language workload extractor with schema validation, request limits, and the $4.50 daily spend kill switch.


## Day 3 — AI extraction and backend security
**Hours worked:** [record actual hours; do not backfill]
**Shipped today:** Added a Groq-backed natural-language extraction endpoint, strict structured output schema, Zod validation, a browser API adapter, Redis-backed rolling IP rate limiting, and rolling 24-hour AI spend reservation/settlement. Added Day 3 environment documentation and architecture notes. The Day 2 cost engine remains unchanged.
**Learned:** An LLM should extract user-provided workload facts only; deterministic TypeScript remains the source of truth for costs. Serverless security controls need shared storage because instances do not share process memory.
**Stuck on:** Live provider and Redis integration cannot be verified until account credentials are configured. Groq's free tier is not billed, so the default spend rates are zero; the spend guard's monetary cap is meaningful when real paid rates are configured.
**Tomorrow:** Connect the extraction adapter to the React workload form, allow users to review/edit extracted fields, and build the optimization results dashboard.



## Day 4 — Frontend integration and dashboard

- Implemented a responsive TokenWise workspace with workload setup and optimization report views.
- Connected natural-language intake to the existing Day 3 serverless extraction endpoint.
- Added editable multi-workload forms, browser-local draft persistence, spend summary cards, spend comparison, savings attribution, workload-level recommendations, optimization stages, warnings, and threshold messaging.
- Added Recharts for dashboard visualizations.
- **Actual time spent:** record your real hours here after completing and verifying the work.
- **Verification:** run the Day 4 commands in README.md and record the actual results; do not mark checks complete until they pass locally.
\n\n## Day 5 — Database and sharing (implementation package)\n\n- Implemented: Supabase SQL migration for reports, workloads, report shares, leads, and email delivery logs.\n- Implemented: server-side report validation and recalculation, PostgreSQL persistence, hashed share tokens, sanitized public report HTML, OpenGraph PNG generation, Resend email endpoint, and consent-based lead capture.\n- Implemented: Day 4 dashboard actions for saving reports, creating/copying share links, emailing reports, and submitting an enterprise-review lead.\n- Security decisions: server-only database/email secrets; RLS with no browser grants; public-field allowlist; Redis-backed email/lead rate limits.\n- Pending user verification: apply the SQL migration, configure Supabase/Resend/Upstash values, run local API flows, confirm email delivery, inspect OG previews on social debuggers, and conduct three genuine customer interviews.\n- Actual time spent: [record actual time; do not backfill].\n- Test results: [record real command output after running locally].\n


# Day 5 Build Log — Fill in after running the project

Do not claim a live integration or completed customer interview until it has actually happened.

- Date:
- Actual time spent:
- Supabase project created: yes / no
- SQL migration applied: yes / no
- Report save tested: pass / fail / not run
- Public share tested: pass / fail / not run
- Social preview inspected: pass / fail / not run
- Resend email tested: pass / fail / not run
- Lead capture tested: pass / fail / not run
- Automated commands and exact results:
- Issues found:
- Fixes made:
- Customer interviews actually completed:
- What I learned:
