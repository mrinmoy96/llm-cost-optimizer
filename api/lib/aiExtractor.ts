import { groqJsonSchema, workloadExtractionSchema, type WorkloadExtraction } from './validation.js';

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-20b';

const SYSTEM_PROMPT = `You are TokenWise's workload data extraction assistant. Extract facts from the user's description; do not calculate costs, savings, or make model recommendations.

Rules:
- Never invent numeric usage values, provider, model, percentages, or quality requirements.
- If a value is absent, return null and mark its field source as "missing".
- Only use "estimated" when the user explicitly gives an approximate value (for example, "around 100k") or the field is a cautious classification inferred from clear context. Never estimate request volume or token counts from industry averages.
- Mark directly stated values as "explicit".
- For every null field, add its field name to missingFields.
- Use provider values: openai, anthropic, google, mistral, deepseek, groq.
- Use taskType values: support, coding, classification, extraction, summarization, reasoning, other.
- Use qualityRequirement values: economy, balanced, must_stay_top_tier. If not stated, use null.
- Percentages must be between 0 and 100. If not stated, return null.
- If essential information is missing, ask one concise clarificationQuestion. Do not fill missing information to avoid asking.
- Return only the requested JSON object.`;

export async function extractWorkload(description: string): Promise<{ data: WorkloadExtraction; usage: { promptTokens: number; completionTokens: number }; model: string }> {
  const openAiKey = process.env.OPENAI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  if (!openAiKey && !groqKey) throw new Error('AI_NOT_CONFIGURED');

  const useOpenAi = Boolean(openAiKey);
  const apiKey = useOpenAi ? openAiKey! : groqKey!;
  const url = useOpenAi ? OPENAI_URL : GROQ_URL;
  const model = useOpenAi
    ? (process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL)
    : (process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL);

  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      temperature: 0,
      max_tokens: Number(process.env.AI_MAX_OUTPUT_TOKENS || 900),
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: description },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'tokenwise_workload', strict: true, schema: groqJsonSchema },
      },
    }),
    signal: AbortSignal.timeout(20_000),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    if (response.status === 429) throw new Error('AI_PROVIDER_RATE_LIMIT');
    throw new Error(`AI_PROVIDER_ERROR:${response.status}:${body.slice(0, 300)}`);
  }

  const payload = await response.json() as {
    choices?: Array<{ message?: { content?: string | null; refusal?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new Error('AI_EMPTY_RESPONSE');

  let parsed: unknown;
  try { parsed = JSON.parse(content); } catch { throw new Error('AI_INVALID_JSON'); }
  const validated = workloadExtractionSchema.safeParse(parsed);
  if (!validated.success) throw new Error('AI_SCHEMA_VALIDATION_FAILED');

  return {
    data: validated.data,
    usage: {
      promptTokens: payload.usage?.prompt_tokens ?? 0,
      completionTokens: payload.usage?.completion_tokens ?? 0,
    },
    model,
  };
}
