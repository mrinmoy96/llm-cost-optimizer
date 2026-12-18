# Retrospective

## What worked

- Keeping the cost engine deterministic made optimization stages easy to test and explain.
- Sequential lever calculations made savings attribution auditable.
- Zod and server-side report recalculation prevented browser totals from becoming trusted data.
- Hashing public share tokens avoided storing the bearer secret itself.
- Keeping manual workload entry independent of AI preserved a useful fallback.

## What was difficult

- Provider pricing changes frequently and does not always map cleanly to model tiers.
- Cache write/read, batch, context-band, and storage policies differ across providers.
- Sharing the full application locally requires Vercel functions and external credentials, not only the Vite server.
- Customer evidence is more important than plausible feature ideas but must be collected honestly.

## What I would improve next

- Add task-specific evaluation datasets and quality gates before recommending model switches.
- Move dated pricing into a versioned, refreshable catalog with explicit source checks.
- Add provider credential storage and live usage ingestion for invoice-level estimates.
- Add authentication, report ownership, deletion controls, and share management.
- Replace approximate routing assumptions with measured routing and quality telemetry.
- Add automated integration tests for Supabase, Redis, Resend, and public share flows.

## Technical debt

- The 20% commitment discount is an assignment assumption, not a negotiated rate.
- Cache storage fees and context-length bands are incomplete.
- The UI does not yet show source or checked-date detail for every model result.
- Public sharing has no expiry management UI.
- Customer interviews and live deployment evidence are not yet completed.
