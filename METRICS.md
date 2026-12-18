# Product Metrics

## Product funnel

- Workloads created
- Extraction requests attempted
- Extraction success rate
- Manual entries completed
- Reports calculated
- Reports saved
- Share links created
- Share links opened
- Reports emailed
- Enterprise leads submitted
- Consent-explicit lead conversion rate

## Cost and reliability

- AI extraction latency
- AI extraction validation failure rate
- Groq/provider error rate
- Redis rate-limit trigger rate
- 24-hour AI spend reservations and actual usage
- Report save success and failure rate
- Public share 404 and revoke rates
- Email provider acceptance and delivery failure rates
- OG-image generation success rate
- API p95 and p99 latency

## Customer value

- Median baseline monthly spend
- Median estimated monthly savings
- Savings percentage by workload
- Savings by lever: model switching, caching, batching, routing, and capacity
- Percentage of reports with at least one actionable recommendation
- Percentage of recommendations without warnings
- Measured savings after a customer implements a recommendation
- Estimated versus actual quality degradation

## Quality gates

A model recommendation should not ship as a strong quality claim without:

- A workload-specific evaluation set
- A human-approved pass threshold
- Schema and correctness checks
- Latency and refusal measurements
- Observed cost and savings checks

## Dashboard / reporting

Track metrics by week and by product milestone. Separate technical events from customer outcomes, and mark all live-data and interview results with source dates.

## Success thresholds for the assignment

- All quality checks pass locally.
- Database, share, OG, email, and lead flows are verified or clearly marked as not run.
- At least three genuine interviews are completed with consent and anonymization.
- Repeated customer pain points are recorded in `CUSTOMER_CONVERSATIONS.md`.
- Live behavior is documented in `TESTS.md` and `BUILD_LOG.md`.
