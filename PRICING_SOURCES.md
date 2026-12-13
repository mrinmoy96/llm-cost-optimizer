# Pricing Sources

**Currency:** USD. **Unit:** USD per 1,000,000 tokens unless stated otherwise. **Checked:** 2026-12-12.

This is a snapshot for the assignment, not a guarantee of the price on a customer's invoice. Provider prices can vary by region, context length, service tier, modality, negotiated contract, and model version. Before the cost engine is connected to live model IDs, re-check each linked provider page and record the exact model ID and effective date. Use standard synchronous text-token prices as the baseline unless a row explicitly says otherwise.

## Model token prices

| Provider | Model / API ID | Tier candidate | Input | Output | Cached input | Source |
|---|---|---:|---:|---:|---:|---|
| OpenAI | GPT-6.3 Astra (`gpt-6.3-astra`) | Frontier | $8.00 | $40.00 | $0.40 | [OpenAI pricing](https://developers.openai.com/api/docs/pricing) |
| OpenAI | GPT-6.2 Sol (`gpt-6.2-sol`) | Mid | $2.00 | $10.00 | $0.10 | [OpenAI pricing](https://developers.openai.com/api/docs/pricing) |
| OpenAI | GPT-6 Luna (`gpt-6-luna`) | Small | $0.10 | $0.50 | $0.01 | [OpenAI pricing](https://developers.openai.com/api/docs/pricing) |
| Anthropic | Claude Fable 5.2 (`claude-fable-5-2`) | Frontier | $8.00 | $40.00 | $0.20 | [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| Anthropic | Claude Sonnet 5.5 (`claude-sonnet-5-5`) | Mid | $2.00 | $10.00 | $0.10 | [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| Anthropic | Claude Haiku 5.5 (`claude-haiku-5-5`) | Small | $0.10* | $0.50* | Provider pricing page; verify selected usage band |
| Google Gemini | Gemini 3.1 Pro Preview (`gemini-3.1-pro-preview`) | Frontier | $2.00** | $12.00** | $0.20** | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| Google Gemini | Gemini 3.6 Flash (`gemini-3.6-flash`) | Mid | $1.50 | $7.50 | $0.15 | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| Google Gemini | Gemini 3.1 Flash-Lite (`gemini-3.1-flash-lite`) | Small | $0.25 | $1.50 | $0.025 | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| Mistral | Mistral Large 4 | Frontier | $0.70 | $2.10 | $0.07 | [Mistral pricing](https://docs.mistral.ai/inference/pricing) |
| Mistral | Mistral Small 4 | Mid | $0.15 | $0.60 | Not listed | [Mistral pricing](https://docs.mistral.ai/inference/pricing) |
| Mistral | Ministral 3 (3B) | Small | $0.10 | $0.10 | Not listed | [Mistral pricing](https://docs.mistral.ai/inference/pricing) |
| DeepSeek | DeepSeek-V4.1-Flash-1017 (`deepseek-flash`) | Small / only current documented API tier | $0.15 off-peak; $0.30 peak | $0.60 off-peak; $1.20 peak | $0.003 off-peak; $0.006 peak | [DeepSeek Models & Pricing](https://api-docs.deepseek.com/quick_start/pricing/) |
| Groq (hosted open-weight) | GPT-OSS 120B (`openai/gpt-oss-120b`) | Frontier candidate | $0.15 | $0.60 | $0.075 | [Groq supported models](https://console.groq.com/docs/models) |
| Groq (hosted open-weight) | GPT-OSS 20B (`openai/gpt-oss-20b`) | Small | $0.075 | $0.30 | $0.0375 | [Groq supported models](https://console.groq.com/docs/models) |
| Groq (hosted open-weight) | Qwen 3.8 27B (`qwen/qwen3.8-27b`) | Mid | $0.80 | $4.00 | Not listed | [Groq supported models](https://console.groq.com/docs/models) |

\* Anthropic's current page lists Haiku 5.5 from $0.10 input / $0.50 output per MTok for prompts up to 100K tokens; larger prompt bands have different pricing. Model this with an explicit prompt-length band, not as a universal rate.

\** Gemini 3.1 Pro pricing shown is for prompts up to 200K tokens. Above 200K, the input/output/cache rates change to $4.00 / $18.00 / $0.40 per MTok. The engine must not use the <=200K rate for longer prompts.

## Caching policies

| Provider | Documented policy | Calculation treatment |
|---|---|---|
| OpenAI | Cached input is separately priced by model. Cache write rates and eligible prefixes vary by model and cache duration. | Price cache-hit tokens at the model's cached-input rate. Do not assume every repeated token is eligible; require stable prefix and provider threshold. |
| Anthropic | 5-minute cache write is 1.25x base input; 1-hour write is 2x; cache reads are typically 0.1x, with model-specific lower multipliers. | Include cache-write cost and cache-read cost; only credit savings when expected reads offset writes. |
| Google Gemini | Context caching is available on supported models; cached token rate and storage-per-hour fees are model-specific. | Include cached token rate plus cache storage time. Do not assume all models have cache support. |
| Mistral | Pricing page lists cached-input rates for supported models (e.g. Mistral Large 4 $0.07/MTok; selected models have no published cached rate). | Apply only where a cached-input price is published for that model. |
| DeepSeek | Automatic context caching; cache hit and cache miss are billed at different rates. Current rates also vary between peak and off-peak windows. | Use cache-hit rate only for provider-reported eligible hit tokens; do not infer hits from repeated-prefix percentage alone. |
| Groq | Automatic prefix caching on supported models; documented 50% lower price on cached input for GPT-OSS 20B/120B. | Apply cached rate only to supported models and successful cache hits. |

## Batch / asynchronous pricing

| Provider | Published discount / policy | Important limitation |
|---|---|---|
| OpenAI | Batch pricing is 50% below standard input and output token rates on eligible models. | Batch is asynchronous; verify model eligibility and completion window. |
| Anthropic | Batch API is 50% off input and output tokens. | Use only for requests that can tolerate asynchronous completion. |
| Google Gemini | Batch API pricing is 50% below standard on eligible models. | Batch and context-cache prices may differ; use the batch table, not an extra generic 50% on an already-discounted rate. |
| Mistral | Batch is advertised at half price. | Confirm model availability and batch eligibility before applying. |
| DeepSeek | No general token-batch discount is listed in the current model pricing table. Off-peak rates are 50% of peak rates. | Do not invent a batch discount. Off-peak is a time-of-day price schedule, not the same feature as a batch API. |
| Groq | Batch API is 50% below synchronous pricing for listed supported models. | Groq states batch discount does not stack with prompt caching; batch tokens are billed at the batch rate regardless of cache status. |

## Official sources and verification dates

- OpenAI: [API pricing](https://developers.openai.com/api/docs/pricing) — checked 2026-12-12.
- Anthropic: [Claude Platform pricing](https://platform.claude.com/docs/en/about-claude/pricing) — checked 2026-12-12.
- Google: [Gemini Developer API pricing](https://ai.google.dev/gemini-api/docs/pricing) — checked 2026-12-12.
- Mistral: [Mistral API pricing](https://docs.mistral.ai/inference/pricing) — checked 2026-12-12.
- DeepSeek: [Models & Pricing](https://api-docs.deepseek.com/quick_start/pricing/) and [model update notes](https://api-docs.deepseek.com/updates/) — checked 2026-12-12.
- Groq: [Supported models](https://console.groq.com/docs/models), [Batch API](https://console.groq.com/docs/batch), and [Prompt caching](https://console.groq.com/docs/prompt-caching) — checked 2026-12-12.

## Known catalog gaps / implementation cautions

1. DeepSeek's public current pricing table lists Flash and Pro, while the provider's September 2026 update says Pro requests route to Flash until a new Pro launches. Do not present Pro as an independent active tier until the provider confirms a distinct endpoint and price. This means DeepSeek does not yet have three defensible active tiers in this snapshot.
2. Groq provides priced open-weight candidates including GPT-OSS 20B/120B and Qwen 3.8 27B. Some Llama endpoints may be enterprise/contact-sales only or deprecated. Do not use a deprecated Llama model as a current priced option.
3. A model price is not a quality score. Model-tier placement is a provisional product hypothesis and must be validated by task-specific benchmarks and, ideally, customer evaluation.
4. The cost engine should store source URL, checked date, currency, per-million rates, context band, cache support, batch support, and model status alongside each model record.

## Day 2 engine mapping notes

- The TypeScript catalog in `src/domain/modelCatalog.ts` mirrors the model rows above. DeepSeek uses the peak rates ($0.30 input / $1.20 output / $0.006 cached input per MTok) so the baseline is not accidentally priced using an off-peak schedule; the UI should disclose this assumption.
- Claude Haiku 5.5 is not assigned a cached-input rate in code because the source snapshot does not provide a confirmed numeric cache rate for that row. The engine therefore does not claim cache savings for it.
- Anthropic's cache write multiplier is modeled at 1.25x (the documented 5-minute write case). A production implementation should let users select cache duration and should model 1-hour writes separately.
- The initial Gemini cached-input rate is used as a token-rate estimate, but the separate cache-storage fee is not included in this Day 2 engine. This limitation is disclosed in `TESTS.md`.
- The catalog's model IDs and prices are a dated assignment snapshot, not a live price feed. Always re-verify model availability, prompt-length bands, service tier, and regional rates before presenting a production quote.
