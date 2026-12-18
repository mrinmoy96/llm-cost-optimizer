# Development Log

This log records implementation progress without presenting unverified integrations or customer activity as complete.

## Day 1 — Foundation

Built the React, Vite, TypeScript, and styling foundation. Added CI, pricing-source research, model-tier hypotheses, and the initial repository structure.

## Day 2 — Cost engine

Added typed workload and model contracts. Implemented the sequential model-switch, caching, batching, routing, and committed-capacity calculations. Added deterministic Vitest coverage and documented price and quality limitations.

## Day 3 — AI extraction and controls

Added a serverless Groq-backed extraction endpoint, Zod validation, Redis IP request limits, a 24-hour spend guard, and a browser-safe API adapter. The AI layer only extracts fields; it does not calculate savings.

## Day 4 — Frontend dashboard

Integrated natural-language intake with manual workload editing. Added local draft persistence, charted summaries, workload recommendations, attribution, warnings, and desktop/mobile UI.

## Day 5 — Persistence and sharing

Implemented Supabase persistence, server-side report recalculation, hashed public share tokens, public report rendering, OpenGraph previews, Resend email, consented lead capture, and Redis protections.

## Verification status

Some local and live checks remain pending until credentials are configured and the application is run. Update `BUILD_LOG.md`, `TESTS.md`, and `CUSTOMER_CONVERSATIONS.md` only with observed results.
