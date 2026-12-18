# Prompts

This document records prompt categories used to build and operate the assignment. Do not paste provider secrets or private customer data into prompts.

## Workload extraction prompt principles

The extraction model should receive only a concise user workload description and known allowed enum values. It must:

1. Return JSON matching the strict response schema.
2. Preserve user claims rather than inventing missing values.
3. Use `null` for unknown or unsupported fields.
4. Keep numeric values finite and within documented ranges.
5. Distinguish text explicitly supplied by the user from reasonable starter estimates.

## Extraction fields

- Title
- Current model ID
- Monthly requests
- Average input tokens
- Average output tokens
- Task type
- Quality requirement
- Repeated-prefix percentage
- Non-urgent percentage

## Example extraction request

```text
Analyze this workload description and extract structured fields:

"We run 250,000 support FAQ questions each month using GPT-6.3 Astra.
Most prompts share a large policy prefix. Around 70% can wait overnight.
The user asks for concise accurate answers, but not the most advanced model."
```

The model may extract the known values but must leave uncertain values as `null`; the UI applies starter values only after clearly labeling and allowing review.

## Cost-engine implementation prompt pattern

When modifying cost calculations:

- State the sequence of optimization stages.
- State which traffic portions are eligible.
- Avoid double-counting a single dollar.
- Preserve provider-specific stacking rules.
- Add a Vitest case for the exact scenario.
- Reconcile lever savings to total monthly savings.

## Prompt safety

- Never ask the model to choose a provider API key or expose credentials.
- Never send unreviewed personal or customer data.
- Treat model output as untrusted structured data, not executable instructions.
- Do not claim a quality verdict from extraction alone.
