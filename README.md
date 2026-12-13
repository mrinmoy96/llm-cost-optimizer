# Meterline LLM Cost Optimizer

A public-facing tool that helps engineering teams understand their LLM API spend and identify defensible savings from model selection, prompt caching, batch processing, and routing. This repository is being built as a six-day take-home assignment; the Day 1 scaffold establishes the React, TypeScript, Tailwind, and CI foundation.

## Status

- [x] Day 1: React/Vite/TypeScript/Tailwind scaffold
- [x] Day 1: CI workflow for lint, type-check, tests, and production build
- [x] Day 1: Pricing source catalog and model-tier rationale
- [ ] Day 2: Deterministic cost engine and calculation tests
- [ ] Day 3: Serverless natural-language intake and cost controls
- [ ] Day 4: Workload form and results dashboard
- [ ] Day 5: PostgreSQL persistence, email, and shareable report
- [ ] Day 6: Deployment, documentation, and demo

## Quick start

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## Quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Environment variables

No API keys are required for the Day 1 frontend. Later server-side functions will use the variables documented in `.env.example`. Do not put provider secrets in variables prefixed with `VITE_` because those are exposed to the browser bundle.

## Decisions

1. **React + Vite:** small client application, fast local feedback, and a simple production build.
2. **TypeScript strict mode:** pricing and workload data need explicit types to prevent silent calculation mistakes.
3. **Tailwind CSS v4:** utility-first styling with Vite integration and no separate PostCSS configuration.
4. **Vitest:** same TypeScript/Vite ecosystem for fast deterministic unit tests.
5. **Serverless API boundary:** LLM calls and provider credentials will stay server-side; the cost engine itself will remain deterministic TypeScript.

## Pricing and model quality

See [PRICING_SOURCES.md](./PRICING_SOURCES.md) and [MODEL_TIERS.md](./MODEL_TIERS.md). Prices are a dated snapshot, not a promise of current billing. Verify provider pages again before submission and before publishing live calculations.

## Screenshots and demo

To be added after the UI and deployed app are complete.

## Day 2 — Cost engine

The deterministic calculation engine is in `src/domain/`. It applies baseline spend, model selection, repeated-prefix caching, non-urgent batch processing, eligible frontier routing, and the Meterline 20% committed-capacity assumption in that order. See `TESTS.md` for automated test coverage and assumptions.

```bash
npm test
npm run typecheck
```
