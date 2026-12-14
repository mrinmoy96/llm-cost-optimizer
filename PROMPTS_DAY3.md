# Day 3 AI Prompt

The system prompt is maintained in `api/lib/aiExtractor.ts` as `SYSTEM_PROMPT`.

Core rules:
- Extract only workload facts.
- Never invent request volume or token counts.
- Preserve missing values as null.
- Mark explicit, estimated and missing provenance.
- Ask a concise clarification question when essential information is missing.
- Never calculate costs or savings.

Failure example to test: "We have a busy app and use AI." Expected: no fabricated request volume, token counts, provider or model; missing fields are listed and a clarification question is returned.
