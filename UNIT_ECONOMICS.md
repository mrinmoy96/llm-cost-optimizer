# Unit Economics

## Scope

These figures are planning assumptions for a future hosted product, not verified historical results.

## Cost drivers

- Groq extraction requests
- Shared Redis request limits and spend counters
- Supabase database capacity
- Vercel serverless execution
- Resend email delivery
- OG-image generation
- Customer support and implementation engineering

## Baseline assumptions

| Metric | Planning assumption |
|---|---:|
| Free AI extraction requests per IP per hour | 10 |
| AI extraction spend guard | $4.50 / 24-hour rolling reserve |
| Public report storage | PostgreSQL rows per saved snapshot |
| Public share cost | Primarily database reads and edge/serverless execution |
| Email cost | Resend plan and delivery volume |
| Enterprise discount assumption | 20% |

## Per-report economics

Variable cost is the sum of extraction calls, serverless API executions, database storage operations, share-page delivery, OG rendering, and optional email.

A free report should remain low-cost by:

- Keeping extraction optional and rate-limited.
- Using deterministic calculations without paid inference.
- Treating drafts as browser-local data until saved.
- Storing only normalized workloads and summary snapshots.

## Revenue hypotheses

- Free self-service reports for lead generation.
- Paid enterprise assessment based on monthly LLM spend.
- Annual optimization platform subscription for recurring reports and usage monitoring.
- Implementation services for routing, caching, batching, and evaluations.

## Break-even example

For a $500/month enterprise subscription, gross margin is `$500 - incremental variable cost - support allocation`. The product becomes attractive only after cloud usage and implementation cost are lower than customer revenue and the team is confident in measured savings.

## Key metrics

- Cost per extracted workload
- Cost per saved report
- Cost per public share
- Email delivery cost per report
- Free-to-enterprise lead conversion
- Annual savings validated per customer
- Gross margin per enterprise account
- Support and evaluation time per account
