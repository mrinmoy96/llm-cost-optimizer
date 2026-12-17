# Meterline LLM Cost Optimizer

A public-facing tool that helps engineering teams understand their LLM API spend and identify defensible savings from model selection, prompt caching, batch processing, and routing. This repository is being built as a six-day take-home assignment; the Day 1 scaffold establishes the React, TypeScript, Tailwind, and CI foundation.

## Status

- [x] Day 1: React/Vite/TypeScript/Tailwind scaffold
- [x] Day 1: CI workflow for lint, type-check, tests, and production build
- [x] Day 1: Pricing source catalog and model-tier rationale
- [ ] Day 2: Deterministic cost engine and calculation tests
- [x] Day 3: Serverless natural-language intake and cost controls (implementation added; configure secrets and verify deployment)
- [x] Day 4: Workload form and results dashboard (implementation added; verify locally)
- [x] Day 5: PostgreSQL persistence, email, public report links and social preview endpoint (configure credentials and run deployment checks)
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


## Day 3 — AI workload extraction

The Day 3 backend is integrated without changing the Day 2 deterministic cost engine.

- `POST /api/extract-workload` accepts a natural-language description (12–1,500 chars).
- Groq `openai/gpt-oss-20b` extracts structured workload fields using a strict JSON schema.
- Zod validates both the request and model output. Unknown/missing values remain `null`.
- Upstash Redis provides a rolling 10-requests/IP/hour limit and rolling 24-hour spend reservations.
- The server pauses AI extraction at the $4.50 rolling spend cap. Manual entry is independent and remains available.
- `src/services/extractWorkload.ts` is the browser-side adapter. It calls only the server endpoint.

### Day 3 setup

1. Copy `.env.example` to `.env`.
2. Create a Groq API key at https://console.groq.com/keys and set `GROQ_API_KEY`.
3. Create an Upstash Redis REST database and set both `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
4. Run `npm install`, then `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`.
5. Deploy to Vercel to use the root `api/` serverless function. For local API testing, run with Vercel CLI (`vercel dev`) rather than Vite alone.

**Security:** `.env` is ignored by Git. Never add `VITE_GROQ_API_KEY`; browser variables are public. Do not send API keys in chat or commit them.

**Free-tier note:** Groq free usage is not billed, so the default spend rates are zero. The $4.50 rolling guard is implemented, but actual tracked spend will remain zero on a zero-priced tier. Free-tier request quotas remain provider-controlled.


## Day 4 — Frontend integration and optimization dashboard

Day 4 connects the React application to the existing Day 2 deterministic cost engine and Day 3 extraction endpoint.

- Add, edit, and remove multiple workloads; manual entry does not depend on AI availability.
- Send natural-language descriptions to `POST /api/extract-workload` through the browser-safe service adapter. No provider key is exposed to the frontend.
- Extracted values are inserted into an editable workload. Missing values receive clearly disclosed starter values and must be reviewed before relying on the estimate.
- Display baseline spend, optimized spend, monthly/yearly savings, workload recommendations, sequential savings attribution, and warnings.
- Persist the current workload draft in browser `localStorage`. This is local progress only, not a shared or server-side saved report.
- Show an enterprise opportunity message above $1,000/month and a low-savings message below $50/month. Lead capture and report sharing are Day 5 scope.

### Day 4 setup and checks

```bash
npm install
npm run dev
npm test
npm run typecheck
npm run typecheck:api
npm run lint
npm run build
```

The dashboard uses the price snapshot in `src/domain/modelCatalog.ts`. Re-check official pricing and quality evidence before presenting the estimate as a current quote. The chart is a visualization of the deterministic engine output; it does not make independent cost calculations.
\n\n## Day 5 — PostgreSQL, saved reports and sharing\n\nDay 5 adds server-side persistence and sharing to the Day 4 dashboard. The browser sends report inputs; the server validates them and **recalculates the cost summary** with the existing deterministic engine before saving.\n\n### Database setup (Supabase PostgreSQL)\n\n1. Create a Supabase project.\n2. Open **SQL Editor** and run `supabase/migrations/0001_tokenwise_reports.sql`.\n3. From your Supabase project settings, copy the Project URL and a server-side Secret key. The older service-role key name is supported too.\n4. Add `SUPABASE_URL` and `SUPABASE_SECRET_KEY` to `.env` and to Vercel Environment Variables. Never expose either key in the Vite frontend.\n\nTables created: `reports`, `workloads`, `report_shares`, `leads`, and `email_delivery_logs`. RLS is enabled and browser roles receive no table grants. API functions use the server-side secret.\n\n### Email setup (Resend)\n\n1. Create a Resend account and API key.\n2. Verify a sending domain for production email.\n3. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. The sender must be permitted by your Resend account.\n\n### Local run\n\nThe Vite dev server does not run Vercel serverless functions. Install/use Vercel CLI and start the complete stack:\n\n```bash\nnpm install\nnpm install -g vercel\nvercel dev\n```\n\nSet `APP_BASE_URL=http://localhost:3000` for local share links. For deployment, set it to your public HTTPS domain (or rely on `VERCEL_URL`).\n\n### Day 5 APIs\n\n- `POST /api/reports` — validate workloads, recompute costs on the server, persist report and workload rows.\n- `POST /api/reports/:id/share` — create a high-entropy public token; only the SHA-256 token hash is stored.\n- `GET /share/:token` — public, sanitized HTML with OpenGraph and Twitter metadata. Vercel rewrites this route to `api/share/[token].ts`.\n- `GET /api/report-og?token=...` — dynamic 1200×630 PNG social preview.\n- `POST /api/reports/:id/email` — send the report summary with Resend.\n- `POST /api/leads` — persist enterprise contact details only with explicit consent.\n\n### Privacy notes and limitations\n\nPublic reports use an allowlist and omit contact details, company details, lead messages, and internal IDs. A public link is a bearer link: anyone who receives it can view the sanitized summary. Reports do not yet have user ownership/authentication; add Supabase Auth and owner-scoped RLS before using real customer data in production. The social share page is marked `noindex,nofollow`.\n\nThe three required customer interviews are **not fabricated**. `CUSTOMER_CONVERSATIONS.md` contains a question guide and blank notes for three genuine interviews. Complete it only after speaking with real participants.\n\n### Day 5 checks\n\n```bash\nnpm test\nnpm run typecheck\nnpm run lint\nnpm run build\n```\n\nAlso test save/share/email/lead flows against your own Supabase and Resend credentials in `vercel dev`; ZIP creation does not verify live external services.\n