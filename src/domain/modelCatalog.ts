import type { ModelPrice, ModelTier, TaskType } from './types';

/**
 * Price snapshot transcribed from PRICING_SOURCES.md (USD per 1M tokens).
 * Re-check official provider pricing before using this catalog for a real quote.
 */
export const MODEL_CATALOG: ModelPrice[] = [
  { id: 'gpt-6.3-astra', provider: 'OpenAI', name: 'GPT-6.3 Astra', tier: 'frontier', inputPricePerMillion: 8, outputPricePerMillion: 40, cachedInputPricePerMillion: 0.4, supportsBatch: true, batchDiscount: 0.5, sourceUrl: 'https://developers.openai.com/api/docs/pricing', checkedAt: '2026-12-12', active: true },
  { id: 'gpt-6.2-sol', provider: 'OpenAI', name: 'GPT-6.2 Sol', tier: 'mid', inputPricePerMillion: 2, outputPricePerMillion: 10, cachedInputPricePerMillion: 0.1, supportsBatch: true, batchDiscount: 0.5, sourceUrl: 'https://developers.openai.com/api/docs/pricing', checkedAt: '2026-12-12', active: true },
  { id: 'gpt-6-luna', provider: 'OpenAI', name: 'GPT-6 Luna', tier: 'small', inputPricePerMillion: 0.1, outputPricePerMillion: 0.5, cachedInputPricePerMillion: 0.01, supportsBatch: true, batchDiscount: 0.5, sourceUrl: 'https://developers.openai.com/api/docs/pricing', checkedAt: '2026-12-12', active: true },
  { id: 'claude-fable-5-2', provider: 'Anthropic', name: 'Claude Fable 5.2', tier: 'frontier', inputPricePerMillion: 8, outputPricePerMillion: 40, cachedInputPricePerMillion: 0.2, cacheWriteMultiplier: 1.25, supportsBatch: true, batchDiscount: 0.5, sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing', checkedAt: '2026-12-12', active: true },
  { id: 'claude-sonnet-5-5', provider: 'Anthropic', name: 'Claude Sonnet 5.5', tier: 'mid', inputPricePerMillion: 2, outputPricePerMillion: 10, cachedInputPricePerMillion: 0.1, cacheWriteMultiplier: 1.25, supportsBatch: true, batchDiscount: 0.5, sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing', checkedAt: '2026-12-12', active: true },
  { id: 'claude-haiku-5-5', provider: 'Anthropic', name: 'Claude Haiku 5.5', tier: 'small', inputPricePerMillion: 0.1, outputPricePerMillion: 0.5, cacheWriteMultiplier: 1.25, supportsBatch: true, batchDiscount: 0.5, sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing', checkedAt: '2026-12-12', active: true },
  { id: 'gemini-3.1-pro-preview', provider: 'Google', name: 'Gemini 3.1 Pro Preview', tier: 'frontier', inputPricePerMillion: 2, outputPricePerMillion: 12, cachedInputPricePerMillion: 0.2, supportsBatch: true, batchDiscount: 0.5, sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing', checkedAt: '2026-12-12', active: true },
  { id: 'gemini-3.6-flash', provider: 'Google', name: 'Gemini 3.6 Flash', tier: 'mid', inputPricePerMillion: 1.5, outputPricePerMillion: 7.5, cachedInputPricePerMillion: 0.15, supportsBatch: true, batchDiscount: 0.5, sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing', checkedAt: '2026-12-12', active: true },
  { id: 'gemini-3.1-flash-lite', provider: 'Google', name: 'Gemini 3.1 Flash-Lite', tier: 'small', inputPricePerMillion: 0.25, outputPricePerMillion: 1.5, cachedInputPricePerMillion: 0.025, supportsBatch: true, batchDiscount: 0.5, sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing', checkedAt: '2026-12-12', active: true },
  { id: 'mistral-large-4', provider: 'Mistral', name: 'Mistral Large 4', tier: 'frontier', inputPricePerMillion: 0.7, outputPricePerMillion: 2.1, cachedInputPricePerMillion: 0.07, supportsBatch: true, batchDiscount: 0.5, sourceUrl: 'https://docs.mistral.ai/inference/pricing', checkedAt: '2026-12-12', active: true },
  { id: 'mistral-small-4', provider: 'Mistral', name: 'Mistral Small 4', tier: 'mid', inputPricePerMillion: 0.15, outputPricePerMillion: 0.6, supportsBatch: true, batchDiscount: 0.5, sourceUrl: 'https://docs.mistral.ai/inference/pricing', checkedAt: '2026-12-12', active: true },
  { id: 'ministral-3-3b', provider: 'Mistral', name: 'Ministral 3 (3B)', tier: 'small', inputPricePerMillion: 0.1, outputPricePerMillion: 0.1, supportsBatch: true, batchDiscount: 0.5, sourceUrl: 'https://docs.mistral.ai/inference/pricing', checkedAt: '2026-12-12', active: true },
  { id: 'deepseek-flash', provider: 'DeepSeek', name: 'DeepSeek-V4.1-Flash-1017', tier: 'small', inputPricePerMillion: 0.3, outputPricePerMillion: 1.2, cachedInputPricePerMillion: 0.006, supportsBatch: false, batchDiscount: 0, sourceUrl: 'https://api-docs.deepseek.com/quick_start/pricing/', checkedAt: '2026-12-12', active: true },
  { id: 'openai-gpt-oss-120b', provider: 'Groq (hosted open-weight)', name: 'GPT-OSS 120B', tier: 'frontier', inputPricePerMillion: 0.15, outputPricePerMillion: 0.6, cachedInputPricePerMillion: 0.075, supportsBatch: true, batchDiscount: 0.5, batchDoesNotStackWithCache: true, sourceUrl: 'https://console.groq.com/docs/models', checkedAt: '2026-12-12', active: true },
  { id: 'qwen-3.8-27b', provider: 'Groq (hosted open-weight)', name: 'Qwen 3.8 27B', tier: 'mid', inputPricePerMillion: 0.8, outputPricePerMillion: 4, supportsBatch: true, batchDiscount: 0.5, batchDoesNotStackWithCache: true, sourceUrl: 'https://console.groq.com/docs/models', checkedAt: '2026-12-12', active: true },
  { id: 'openai-gpt-oss-20b', provider: 'Groq (hosted open-weight)', name: 'GPT-OSS 20B', tier: 'small', inputPricePerMillion: 0.075, outputPricePerMillion: 0.3, cachedInputPricePerMillion: 0.0375, supportsBatch: true, batchDiscount: 0.5, batchDoesNotStackWithCache: true, sourceUrl: 'https://console.groq.com/docs/models', checkedAt: '2026-12-12', active: true },
];

const tierRank: Record<ModelTier, number> = { small: 0, mid: 1, frontier: 2 };

const cheapestThatWorks: Record<TaskType, ModelTier> = {
  'classification-extraction': 'small',
  summarization: 'small',
  chat: 'small',
  'rag-qa': 'mid',
  'code-generation': 'mid',
  'agentic-multistep': 'frontier',
};

const goodEnough: Record<TaskType, ModelTier> = {
  'classification-extraction': 'small',
  summarization: 'mid',
  chat: 'mid',
  'rag-qa': 'mid',
  'code-generation': 'mid',
  'agentic-multistep': 'frontier',
};

export function minimumTierForTask(task: TaskType, requirement: 'good-enough' | 'cheapest-that-works' | 'must-stay-frontier'): ModelTier {
  if (requirement === 'must-stay-frontier') return 'frontier';
  return requirement === 'good-enough' ? goodEnough[task] : cheapestThatWorks[task];
}

export function isTierAtLeast(actual: ModelTier, minimum: ModelTier): boolean {
  return tierRank[actual] >= tierRank[minimum];
}

export function findCheapestEligibleModel(
  _task: TaskType,
  minimumTier: ModelTier,
  inputTokens: number,
  outputTokens: number,
  models: ModelPrice[] = MODEL_CATALOG,
): ModelPrice | undefined {
  return models
    .filter((model) => model.active && isTierAtLeast(model.tier, minimumTier))
    .sort((a, b) => {
      const aCost = inputTokens * a.inputPricePerMillion + outputTokens * a.outputPricePerMillion;
      const bCost = inputTokens * b.inputPricePerMillion + outputTokens * b.outputPricePerMillion;
      return aCost - bCost || a.name.localeCompare(b.name);
    })[0];
}
