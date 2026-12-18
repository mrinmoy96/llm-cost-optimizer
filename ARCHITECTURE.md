# Architecture

## System overview

Meterline is a React/Vite application with serverless API functions for AI extraction, report persistence, sharing, email, and lead capture.

```text
Browser
  ├─ Workload form and draft state
  ├─ Deterministic cost engine
  └─ Report/dashboard UI
       │
       ├─ POST /api/extract-workload ──> Groq ──> Zod validation
       │                                  └────> Upstash Redis controls
       │
       └─ /api/reports, /share, /email, /leads
                         │
                         ├──> Supabase PostgreSQL
                         ├──> Resend
                         └──> Upstash Redis
```

## Frontend

- React 19 and TypeScript provide the interface.
- Vite serves the application and builds static assets.
- Workload drafts are stored only in browser `localStorage` until explicitly saved.
- `src/domain/costEngine.ts` is the deterministic source of truth for cost estimates.
- `src/domain/modelCatalog.ts` contains dated model-price and tier data.
- Recharts renders the calculated report data.

## Serverless APIs

- `api/extract-workload.ts` validates natural-language input and extracts structured fields through Groq.
- `api/reports/index.ts` validates, recalculates, and stores report snapshots.
- `api/reports/[id]/share.ts` creates a public high-entropy share token.
- `api/share/[token].ts` renders an allowlisted public report page.
- `api/report-og.tsx` generates a social preview image.
- `api/reports/[id]/email.ts` sends a summary through Resend.
- `api/leads.ts` records consented enterprise leads.

## Trust and security boundaries

Browser inputs and AI output are untrusted. Zod validates API payloads and extracted fields. AI extraction never decides billing totals. The server recalculates reports and does not accept client-submitted cost totals.

Provider credentials, database secrets, and email credentials remain server-only. Public share pages expose only explicitly allowlisted report fields. Share URLs use random bearer tokens whose SHA-256 hashes are stored in PostgreSQL.

## Deployment

Vercel serves the static frontend and `api/` serverless functions. Supabase provides PostgreSQL, Upstash Redis provides shared limits and spend state, and Resend provides transactional email. `vercel dev` is used for local end-to-end API testing because `vite dev` does not execute Vercel functions.

## Detailed notes

- AI extraction: `docs/DAY3_ARCHITECTURE.md`
- Persistence and sharing: `docs/DAY5_ARCHITECTURE.md`
- Database schema: `supabase/migrations/0001_tokenwise_reports.sql`
