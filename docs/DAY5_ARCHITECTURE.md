# Day 5 Architecture — Persistence and Sharing

## Request flow

1. The React dashboard sends only the report title and user-entered workload inputs to `POST /api/reports`.
2. The server validates the payload with Zod and recomputes the entire cost summary using the existing deterministic TypeScript engine. Client-supplied totals are never accepted.
3. The server writes a report snapshot and normalized workload rows to Supabase PostgreSQL using the server-only Supabase secret key.
4. `POST /api/reports/:id/share` generates a 256-bit random URL token. Only its SHA-256 hash is stored in `report_shares`.
5. `/share/:token` is rewritten to a server function. That function resolves the token, returns an allowlisted public report view, and supplies OpenGraph/Twitter metadata.
6. `/api/report-og?token=...` uses `@vercel/og` to generate a 1200×630 PNG card from the public report.
7. `POST /api/reports/:id/email` sends a compact report summary with Resend. An IP-based shared Redis rate limit protects this endpoint.
8. `POST /api/leads` validates explicit consent, looks up savings from the stored report rather than trusting the browser, and stores the lead.

## Data model

- `reports`: immutable saved summary values and full deterministic cost snapshot.
- `workloads`: normalized input and per-workload result rows associated with a report.
- `report_shares`: hashed public bearer tokens, optional expiry and revocation timestamp.
- `leads`: contact information, consent, and linked report.
- `email_delivery_logs`: basic provider acceptance audit.

## Privacy and security

- Supabase secret/service-role credentials are used only in server-side functions; they are never exposed as `VITE_` variables.
- Row-level security is enabled on every table and the anonymous/authenticated browser roles have no table grants.
- Public report rendering uses an explicit allowlist. It omits names, email addresses, company information, lead messages, database IDs, and share-token hashes.
- Public links are bearer links. Anyone who has the link can view the sanitized report. They can be revoked by setting `revoked_at` on the matching `report_shares` row; a management UI is not part of this milestone.
- Email and lead endpoints have Redis-backed request limits.
- There is no user authentication or report ownership model in this assignment milestone. A production SaaS release should add Supabase Auth, owner-scoped RLS, abuse monitoring, deletion/retention controls, and a consent/privacy policy.

## Failure behavior

- Missing database configuration returns a safe 503 message.
- Invalid payloads return 400 without database writes.
- If workload insertion fails after report insertion, the API attempts to delete the report; cascading foreign keys remove child rows.
- Email provider failure does not mark an email as accepted.
- A missing, expired, or revoked share token returns 404.
- Missing Upstash configuration fails closed for email and lead capture instead of disabling rate limits silently.

## Local development

The Vite frontend alone does not serve `/api` routes. Use `vercel dev` for the full application locally and configure `APP_BASE_URL=http://localhost:3000`.
