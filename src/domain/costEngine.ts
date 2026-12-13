import { findCheapestEligibleModel, minimumTierForTask, MODEL_CATALOG } from './modelCatalog';
import type { CostEngineOptions, CostSummary, ModelPrice, SavingsLever, WorkloadInput, WorkloadCostResult } from './types';

const PER_MILLION = 1_000_000;
const DEFAULT_ROUTING_SHARE = 0.6;
const DEFAULT_METERLINE_DISCOUNT = 0.2;
const DEFAULT_CACHE_HIT_RATE = 0.8;

function money(value: number): number {
  return Number(value.toFixed(8));
}

function validateWorkload(workload: WorkloadInput, models: ModelPrice[]): ModelPrice {
  const current = models.find((model) => model.id === workload.currentModelId && model.active);
  if (!current) throw new Error(`Unknown or inactive model: ${workload.currentModelId}`);

  const nonNegativeFields: Array<[string, number]> = [
    ['monthlyRequests', workload.monthlyRequests],
    ['averageInputTokens', workload.averageInputTokens],
    ['averageOutputTokens', workload.averageOutputTokens],
  ];
  for (const [field, value] of nonNegativeFields) {
    if (!Number.isFinite(value) || value < 0) throw new Error(`${field} must be a finite non-negative number`);
  }
  for (const [field, value] of [
    ['repeatedPrefixPercent', workload.repeatedPrefixPercent],
    ['nonUrgentPercent', workload.nonUrgentPercent],
  ] as const) {
    if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error(`${field} must be between 0 and 100`);
  }
  if (!workload.id.trim() || !workload.title.trim()) throw new Error('Each workload requires an id and title');
  return current;
}

function costAtListPrice(workload: WorkloadInput, model: ModelPrice, requestShare = 1): number {
  const requests = workload.monthlyRequests * requestShare;
  const input = requests * workload.averageInputTokens * model.inputPricePerMillion / PER_MILLION;
  const output = requests * workload.averageOutputTokens * model.outputPricePerMillion / PER_MILLION;
  return input + output;
}

/**
 * Caching estimate: only the repeated prefix is eligible. We assume one initial
 * cache write, then an 80% hit rate for subsequent requests. Provider-specific
 * write multipliers are honored where catalogued. Gemini storage fees and any
 * provider-specific cache-window expiry are not modeled yet (see TESTS.md).
 */
function costAfterCaching(workload: WorkloadInput, model: ModelPrice, requestShare = 1): number {
  const requests = workload.monthlyRequests * requestShare;
  if (requests <= 0) return 0;
  const repeatedShare = workload.repeatedPrefixPercent / 100;
  const repeatedTokensPerRequest = workload.averageInputTokens * repeatedShare;
  const normalInputTokensPerRequest = workload.averageInputTokens - repeatedTokensPerRequest;
  const cacheRate = model.cachedInputPricePerMillion;

  const normalInputCost = requests * normalInputTokensPerRequest * model.inputPricePerMillion / PER_MILLION;
  const outputCost = requests * workload.averageOutputTokens * model.outputPricePerMillion / PER_MILLION;
  if (repeatedTokensPerRequest <= 0 || cacheRate === undefined) return normalInputCost + requests * repeatedTokensPerRequest * model.inputPricePerMillion / PER_MILLION + outputCost;

  const nonUrgentShare = workload.nonUrgentPercent / 100;
  const cacheCanApplyTo = model.batchDoesNotStackWithCache && model.supportsBatch ? 1 - nonUrgentShare : 1;
  const cacheRequests = requests * cacheCanApplyTo;
  const hitRequests = Math.max(0, cacheRequests - Math.min(1, cacheRequests)) * DEFAULT_CACHE_HIT_RATE;
  const writeRequests = cacheRequests > 0 ? Math.min(1, cacheRequests) : 0;
  const unhitRequests = Math.max(0, cacheRequests - hitRequests - writeRequests);
  const cacheWriteMultiplier = model.cacheWriteMultiplier ?? 1;
  const cachedPrefixCost = (
    writeRequests * repeatedTokensPerRequest * model.inputPricePerMillion * cacheWriteMultiplier
    + hitRequests * repeatedTokensPerRequest * cacheRate
    + unhitRequests * repeatedTokensPerRequest * model.inputPricePerMillion
  ) / PER_MILLION;

  const uncachedTraffic = requests - cacheRequests;
  const uncachedPrefixCost = uncachedTraffic * repeatedTokensPerRequest * model.inputPricePerMillion / PER_MILLION;
  return normalInputCost + cachedPrefixCost + uncachedPrefixCost + outputCost;
}

function costAfterBatch(workload: WorkloadInput, model: ModelPrice, requestShare = 1): number {
  const afterCache = costAfterCaching(workload, model, requestShare);
  if (!model.supportsBatch || model.batchDiscount <= 0 || workload.nonUrgentPercent <= 0) return afterCache;

  const nonUrgentShare = workload.nonUrgentPercent / 100;
  if (model.batchDoesNotStackWithCache) {
    // For providers that disallow stacking, price non-urgent traffic at batch
    // list rates, and retain caching only on the urgent portion.
    const urgentWorkload = { ...workload, nonUrgentPercent: 0 };
    const urgentCost = costAfterCaching(urgentWorkload, model, requestShare * (1 - nonUrgentShare));
    const batchListCost = costAtListPrice(workload, model, requestShare * nonUrgentShare);
    return urgentCost + batchListCost * (1 - model.batchDiscount);
  }

  const eligibleBatchCost = afterCache * nonUrgentShare;
  return afterCache - eligibleBatchCost * model.batchDiscount;
}

function calculateWorkload(workload: WorkloadInput, options: Required<Pick<CostEngineOptions, 'models' | 'routingEasyRequestShare' | 'meterlineDiscount'>>): WorkloadCostResult {
  const models = options.models;
  const currentModel = validateWorkload(workload, models);
  const baselineMonthlyCost = costAtListPrice(workload, currentModel);

  const minimumTier = minimumTierForTask(workload.taskType, workload.qualityRequirement);
  const candidate = findCheapestEligibleModel(
    workload.taskType,
    minimumTier,
    workload.averageInputTokens,
    workload.averageOutputTokens,
    models,
  );
  // A model switch is made only when it is cheaper at this workload's token mix.
  const candidateCost = candidate ? costAtListPrice(workload, candidate) : Number.POSITIVE_INFINITY;
  const recommendedModel = candidate && candidateCost < baselineMonthlyCost ? candidate : currentModel;
  const afterModelSwitch = costAtListPrice(workload, recommendedModel);
  const afterCaching = costAfterCaching(workload, recommendedModel);
  const afterBatch = costAfterBatch(workload, recommendedModel);

  let routingModel: ModelPrice | undefined;
  let afterRouting = afterBatch;
  if (workload.qualityRequirement === 'must-stay-frontier' && recommendedModel.tier === 'frontier' && workload.monthlyRequests > 0) {
    const smallCandidate = findCheapestEligibleModel(
      workload.taskType,
      'small',
      workload.averageInputTokens,
      workload.averageOutputTokens,
      models.filter((model) => model.tier === 'small'),
    );
    if (smallCandidate) {
      const share = options.routingEasyRequestShare;
      const smallRouteCost = costAfterBatch(workload, smallCandidate, share);
      const frontierRouteCost = costAfterBatch(workload, recommendedModel, share);
      if (smallRouteCost < frontierRouteCost) {
        routingModel = smallCandidate;
        afterRouting = afterBatch - frontierRouteCost + smallRouteCost;
      }
    }
  }

  const optimizedMonthlyCost = afterRouting * (1 - options.meterlineDiscount);
  const savingsByLever = {
    modelSwitch: baselineMonthlyCost - afterModelSwitch,
    caching: afterModelSwitch - afterCaching,
    batch: afterCaching - afterBatch,
    routing: afterBatch - afterRouting,
    meterline: afterRouting - optimizedMonthlyCost,
  };
  const monthlySavings = baselineMonthlyCost - optimizedMonthlyCost;
  const appliedActions: string[] = [];
  const warnings: string[] = [];
  if (recommendedModel.id !== currentModel.id) appliedActions.push(`Switch to ${recommendedModel.name} (${recommendedModel.tier} tier)`);
  if (savingsByLever.caching > 0) appliedActions.push('Cache repeated input prefix');
  if (savingsByLever.batch > 0) appliedActions.push('Batch non-urgent requests');
  if (routingModel) appliedActions.push(`Route ${(options.routingEasyRequestShare * 100).toFixed(0)}% of simpler requests to ${routingModel.name}`);
  if (options.meterlineDiscount > 0) appliedActions.push(`Apply ${(options.meterlineDiscount * 100).toFixed(0)}% Meterline committed-capacity discount`);
  if (recommendedModel.id === currentModel.id && workload.qualityRequirement !== 'must-stay-frontier') {
    warnings.push('No cheaper model in the current catalog met this task’s minimum tier and token-mix cost.');
  }
  if (currentModel.tier !== 'frontier' && workload.qualityRequirement === 'must-stay-frontier') {
    warnings.push('The selected current model is not in the frontier tier, so the input configuration conflicts with the must-stay-frontier requirement.');
  }
  if (workload.repeatedPrefixPercent > 0 && recommendedModel.cachedInputPricePerMillion === undefined) {
    warnings.push(`${recommendedModel.name} has no cached-input rate in the current catalog; caching savings were not applied.`);
  }
  if (workload.qualityRequirement === 'must-stay-frontier' && !routingModel) {
    warnings.push('No cheaper small-model route was available; the workload remains on its frontier model.');
  }

  return {
    workloadId: workload.id,
    title: workload.title,
    currentModel,
    recommendedModel,
    routingModel,
    baselineMonthlyCost: money(baselineMonthlyCost),
    afterModelSwitch: money(afterModelSwitch),
    afterCaching: money(afterCaching),
    afterBatch: money(afterBatch),
    afterRouting: money(afterRouting),
    optimizedMonthlyCost: money(optimizedMonthlyCost),
    monthlySavings: money(monthlySavings),
    yearlySavings: money(monthlySavings * 12),
    savingsByLever: {
      modelSwitch: money(savingsByLever.modelSwitch),
      caching: money(savingsByLever.caching),
      batch: money(savingsByLever.batch),
      routing: money(savingsByLever.routing),
      meterline: money(savingsByLever.meterline),
    },
    appliedActions,
    warnings,
  };
}

export function calculateCostSummary(workloads: WorkloadInput[], options: CostEngineOptions = {}): CostSummary {
  const resolved = {
    models: options.models ?? MODEL_CATALOG,
    routingEasyRequestShare: options.routingEasyRequestShare ?? DEFAULT_ROUTING_SHARE,
    meterlineDiscount: options.meterlineDiscount ?? DEFAULT_METERLINE_DISCOUNT,
  };
  if (resolved.routingEasyRequestShare < 0 || resolved.routingEasyRequestShare > 1) {
    throw new Error('routingEasyRequestShare must be between 0 and 1');
  }
  if (resolved.meterlineDiscount < 0 || resolved.meterlineDiscount > 1) {
    throw new Error('meterlineDiscount must be between 0 and 1');
  }

  const results = workloads.map((workload) => calculateWorkload(workload, resolved));
  const savingsByLever: Record<SavingsLever, number> = {
    modelSwitch: 0, caching: 0, batch: 0, routing: 0, meterline: 0,
  };
  for (const result of results) {
    for (const lever of Object.keys(savingsByLever) as SavingsLever[]) {
      savingsByLever[lever] += result.savingsByLever[lever];
    }
  }
  const baselineMonthlySpend = results.reduce((sum, item) => sum + item.baselineMonthlyCost, 0);
  const optimizedMonthlySpend = results.reduce((sum, item) => sum + item.optimizedMonthlyCost, 0);
  const monthlySavings = baselineMonthlySpend - optimizedMonthlySpend;
  return {
    baselineMonthlySpend: money(baselineMonthlySpend),
    optimizedMonthlySpend: money(optimizedMonthlySpend),
    monthlySavings: money(monthlySavings),
    yearlySavings: money(monthlySavings * 12),
    savingsByLever: {
      modelSwitch: money(savingsByLever.modelSwitch),
      caching: money(savingsByLever.caching),
      batch: money(savingsByLever.batch),
      routing: money(savingsByLever.routing),
      meterline: money(savingsByLever.meterline),
    },
    workloads: results,
  };
}
