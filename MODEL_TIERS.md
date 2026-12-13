# Model Tiers and Task Fit

**Status:** Initial evidence-backed hypotheses, checked 2026-12-12. These are not universal rankings. The model chosen for a workload must satisfy the user's quality requirement and the task-specific evidence below.

## Tier definitions

- **Small:** lowest-cost / throughput-oriented models for bounded, repetitive tasks with clear schemas and straightforward success criteria.
- **Mid:** general-purpose models for conversational support, summarisation, routine coding assistance, and RAG answers where moderate reasoning is required.
- **Frontier:** models reserved for difficult reasoning, long-horizon agent workflows, complex code generation, ambiguous inputs, or high-cost failures.

## Initial provider catalog

| Provider | Small | Mid | Frontier | Notes |
|---|---|---|---|---|
| OpenAI | GPT-6 Luna | GPT-6.2 Sol | GPT-6.3 Astra | Price tiers are clear; quality assignment remains provisional until benchmark testing. |
| Anthropic | Claude Haiku 5.5 | Claude Sonnet 5.5 | Claude Fable 5.2 | Provider describes Haiku for high-volume tasks, Sonnet as balanced, and Fable for demanding reasoning. |
| Google Gemini | Gemini 3.1 Flash-Lite | Gemini 3.6 Flash | Gemini 3.1 Pro Preview | Provider positions Flash-Lite for high-volume/simple processing and Pro for multimodal/agentic capability. |
| Mistral | Ministral 3 (3B) | Mistral Small 4 | Mistral Large 4 | Use provider pricing/model docs; do not equate parameter count alone with quality. |
| DeepSeek | DeepSeek-V4.1-Flash | DeepSeek-V4.1-Flash (same active endpoint) | No distinct current public tier | Catalog gap: don't duplicate one model as three separate options. Verify provider's next model release. |
| Groq hosted open-weight | GPT-OSS 20B | Qwen 3.8 27B | GPT-OSS 120B | Multiple open-weight model families hosted by Groq; treat model weights and inference provider as separate dimensions. |

## Task-to-tier starting recommendations

| Task type | Default candidate tier | When to move up | When small may be sufficient |
|---|---|---|---|
| Classification / extraction | Small | Ambiguous labels, complex policy interpretation, high cost of false positives | Stable taxonomy, short input, structured output validation |
| Summarisation | Small or Mid | Long documents, nuanced synthesis, cross-document reasoning | Short, templated summaries with clear length and content rules |
| Conversational chat | Mid | Multi-turn reasoning, sensitive customer workflows, high escalation cost | FAQ retrieval with constrained answers and reliable fallback |
| RAG / Q&A | Small or Mid | Conflicting sources, multi-hop retrieval, complex citations | Single-document retrieval and answer extraction |
| Code generation | Mid | Architecture changes, multi-file refactors, difficult debugging | Boilerplate, snippets, tests generated from clear specifications |
| Agentic / multi-step | Frontier by default | Escalate for tool selection, planning, recovery, and complex state | Route isolated substeps (classification, extraction) to small models only after evaluation |

## Evidence sources and how to use them

A benchmark is evidence for a particular capability, not a universal model-quality score. Record the benchmark version, evaluation date, model snapshot, prompting method, and score before using it to justify a hard routing decision.

- [Artificial Analysis — Intelligence Index](https://artificialanalysis.ai/): broad independent model comparisons; useful as one signal for general reasoning and price-performance.
- [LiveBench](https://livebench.ai/): contamination-resistant evaluations across reasoning, coding, mathematics, and language; compare task-specific categories.
- [SWE-bench Verified](https://www.swebench.com/): software engineering issue-resolution benchmark; relevant to code generation and repository-level tasks, not chat or classification.
- [Berkeley Function-Calling Leaderboard (BFCL)](https://gorilla.cs.berkeley.edu/leaderboard.html): tool/function calling reliability; relevant to agentic workflows.
- [MMLU-Pro](https://arxiv.org/abs/2406.01574): broad knowledge and reasoning evaluation; use as supporting evidence, not a proxy for all user tasks.
- [Anthropic model overview](https://platform.claude.com/docs/en/about-claude/models/overview): provider capability descriptions and model family distinctions.
- [Gemini API pricing and model descriptions](https://ai.google.dev/gemini-api/docs/pricing): provider's stated use cases for Flash-Lite and Pro.
- [Mistral API pricing and model families](https://docs.mistral.ai/inference/pricing): current model families and published price points.
- [DeepSeek updates](https://api-docs.deepseek.com/updates/): current model availability and model lifecycle notes.
- [Groq supported models](https://console.groq.com/docs/models): hosted open-weight model availability, capability notes, and model IDs.

## Validation policy before recommendations ship

1. Do not choose the cheapest model based on price alone. First filter by a minimum task-fit tier.
2. For each task archetype, build a small evaluation set from representative, anonymised examples. Score correctness, schema validity, completeness, refusal/unsafe-output rate, and latency.
3. Require a human-approved quality threshold before a candidate becomes an automatic recommendation.
4. If benchmark evidence conflicts with internal task evaluation, prefer the workload-specific evaluation and explain the judgment.
5. If no safe cheaper candidate is evidenced, recommend keeping the current model. Do not fabricate savings.
6. Routing between a small and top-tier model is a later optimization and must be evaluated separately. The assignment's routing calculation is only applied to workloads whose quality requirement allows it; never route a user who explicitly says “must stay frontier” without their consent.

## Explicit limitations

The assignment asks for three functional tiers across providers. The current DeepSeek public API catalog does not provide three distinct, active, separately priced model tiers in the sources checked on 2026-12-12. We document that gap rather than inventing model IDs or duplicating one model under multiple tier labels. Groq is included as the hosted open-weight provider, satisfying the separate open-weight-provider requirement.

## Engine eligibility mapping (Day 2 implementation)

The initial deterministic engine uses the following minimum tiers as a transparent heuristic, not a benchmark-certified guarantee:

| Task | `cheapest-that-works` minimum | `good-enough` minimum |
|---|---|---|
| Classification / extraction | Small | Small |
| Summarisation | Small | Mid |
| Conversational chat | Small | Mid |
| RAG / Q&A | Mid | Mid |
| Code generation | Mid | Mid |
| Agentic / multi-step | Frontier | Frontier |

`must-stay-frontier` restricts model switching to frontier-tier candidates. In that case only, the engine may estimate a 60% simple-request route to a small model while retaining 40% on the frontier model. These tier thresholds are product assumptions to validate against representative task datasets; they are not claims that all models in a tier are interchangeable.
