# Day 3 Architecture Notes

## Request flow

React form → `POST /api/extract-workload` → Zod request validation → shared Redis hourly limiter → rolling 24-hour budget reservation → Groq structured-output request → Zod response validation → budget settlement → JSON response → editable frontend fields.

## Trust boundaries

- Browser input is untrusted and capped at 1,500 characters.
- Provider credentials exist only in server environment variables.
- The model output is untrusted until parsed and validated by Zod.
- AI is an extraction layer only. It does not calculate spend, savings, model suitability or optimization results.
- Unknown values remain null; field provenance distinguishes explicit, estimated and missing values.

## Serverless state

Rate limits and budget records live in Upstash Redis. Process memory is not used because serverless requests may execute on different instances. If Redis is unavailable, AI extraction fails closed; manual workload entry should remain independent.

## Budget accounting

A short-lived reservation is made before the provider call. After the provider returns usage, the reservation is settled to actual usage. Failed calls release the reservation. The rolling set prunes records older than 24 hours.

For the Groq Free plan, configured billable rates default to zero. The assignment's $4.50 mechanism remains in place for a later paid tier/provider, but zero-priced free usage will not increment dollar spend. Free-tier request quotas remain separate provider limits.
