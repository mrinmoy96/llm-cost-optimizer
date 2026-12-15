# Tests — Day 2 Cost Engine

## Run locally

```bash
npm install
npm test
npm run typecheck
npm run lint
npm run build
```

## Automated calculation tests

Tests live in `src/domain/costEngine.test.ts` and run with Vitest.

1. Baseline input/output token spend uses per-million-token prices.
2. A workload marked `must-stay-frontier` is not downgraded to a small model.
3. Classification/extraction can switch to a cheaper eligible small model.
4. Caching savings apply only to the repeated input-prefix percentage.
5. Batch savings apply only to the non-urgent request percentage.
6. Smart routing is restricted to `must-stay-frontier` workloads.
7. Meterline's 20% discount is applied after earlier optimization stages.
8. Zero-request workloads return zero costs without division errors.
9. Invalid percentages and unknown model IDs are rejected.
10. Groq batch and caching discounts are applied to separate traffic portions and do not stack.
11. Lever attribution reconciles to total savings, proving that the same dollar is not counted twice.

## Calculation assumptions and limitations

- All catalog prices are USD per 1,000,000 tokens and are sourced from the snapshot in `PRICING_SOURCES.md` (checked 2026-12-12). Refresh prices before any production use.
- Model eligibility is a documented tier heuristic from `MODEL_TIERS.md`, not a guarantee of equivalent output quality. The product must present estimates and validate candidates with workload-specific evaluation.
- The caching estimate applies only to repeated input-prefix tokens. It assumes one initial write, an 80% cache-hit rate among subsequent eligible requests, and the model's catalogued write multiplier. Provider-specific cache-window expiry and Gemini storage fees are not yet modeled.
- Groq batch and caching discounts are not stacked: caching is applied to urgent traffic while batch pricing is applied to non-urgent traffic.
- The batch discount is model-specific and only applies when the catalog marks batch support. DeepSeek is not given an invented batch discount.
- Smart routing is applied only to `must-stay-frontier` workloads. The assignment's assumed split is 60% simpler requests to the small model and 40% retained on the selected frontier model. This is an estimate, not an automatic production routing policy.
- Meterline committed capacity is modeled as a flat 20% discount on the remaining amount, as instructed by the assignment.
- Taxes, currency conversion, minimum spend, rate limits, context-length bands, multimodal tokens, and negotiated enterprise contracts are out of scope for this first engine version.


## Day 4 manual UI verification checklist

- [ ] App loads at the Vite local URL without console errors.
- [ ] Add a second workload, edit its fields, and remove it.
- [ ] Refresh the page and confirm workloads remain in the same browser.
- [ ] Enter a natural-language description and confirm AI extraction fills an editable workload when Vercel API credentials are configured.
- [ ] Test the AI failure path and confirm manual entry still works.
- [ ] Change token/request values and confirm the spend metrics and charts update.
- [ ] Confirm model recommendations and warning text match the cost engine output.
- [ ] Confirm enterprise messaging appears above $1,000 monthly savings and low-savings messaging below $50.
- [ ] Check the layout at desktop and mobile widths.
- [ ] Confirm no Groq or Redis secret appears in browser source or network requests.
