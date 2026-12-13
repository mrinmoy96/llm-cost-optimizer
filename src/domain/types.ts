export type ModelTier = 'small' | 'mid' | 'frontier';

export type TaskType =
  | 'chat'
  | 'classification-extraction'
  | 'summarization'
  | 'code-generation'
  | 'rag-qa'
  | 'agentic-multistep';

export type QualityRequirement =
  | 'must-stay-frontier'
  | 'good-enough'
  | 'cheapest-that-works';

export interface ModelPrice {
  id: string;
  provider: string;
  name: string;
  tier: ModelTier;
  inputPricePerMillion: number;
  outputPricePerMillion: number;
  /** Price for a successfully cached input token. Undefined means no modeled cache rate. */
  cachedInputPricePerMillion?: number;
  /** Anthropic-style cache-write multiplier; defaults to 1 for a normal-priced initial write. */
  cacheWriteMultiplier?: number;
  supportsBatch: boolean;
  batchDiscount: number;
  /** Groq documents that batch pricing does not stack with prompt caching. */
  batchDoesNotStackWithCache?: boolean;
  sourceUrl: string;
  checkedAt: string;
  active: boolean;
}

export interface WorkloadInput {
  id: string;
  title: string;
  currentModelId: string;
  monthlyRequests: number;
  averageInputTokens: number;
  averageOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Percentage of input tokens that belong to a reusable prefix, from 0 to 100. */
  repeatedPrefixPercent: number;
  /** Percentage of requests that can wait up to 24 hours, from 0 to 100. */
  nonUrgentPercent: number;
}

export type SavingsLever =
  | 'modelSwitch'
  | 'caching'
  | 'batch'
  | 'routing'
  | 'meterline';

export interface LeverSavings {
  modelSwitch: number;
  caching: number;
  batch: number;
  routing: number;
  meterline: number;
}

export interface WorkloadCostResult {
  workloadId: string;
  title: string;
  currentModel: ModelPrice;
  recommendedModel: ModelPrice;
  routingModel?: ModelPrice;
  baselineMonthlyCost: number;
  afterModelSwitch: number;
  afterCaching: number;
  afterBatch: number;
  afterRouting: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  yearlySavings: number;
  savingsByLever: LeverSavings;
  appliedActions: string[];
  warnings: string[];
}

export interface CostSummary {
  baselineMonthlySpend: number;
  optimizedMonthlySpend: number;
  monthlySavings: number;
  yearlySavings: number;
  savingsByLever: LeverSavings;
  workloads: WorkloadCostResult[];
}

export interface CostEngineOptions {
  models?: ModelPrice[];
  /** Assignment assumption: 60% of simpler requests can use a small model. */
  routingEasyRequestShare?: number;
  /** Assignment assumption: flat 20% Meterline committed-capacity discount. */
  meterlineDiscount?: number;
}
