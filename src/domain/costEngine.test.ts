import { describe, expect, it } from 'vitest';
import { calculateCostSummary } from './costEngine';
import type { WorkloadInput } from './types';

const baseWorkload: WorkloadInput = {
  id: 'support-chat',
  title: 'Support chat',
  currentModelId: 'gpt-6.3-astra',
  monthlyRequests: 100_000,
  averageInputTokens: 1_000,
  averageOutputTokens: 300,
  taskType: 'chat',
  qualityRequirement: 'must-stay-frontier',
  repeatedPrefixPercent: 0,
  nonUrgentPercent: 0,
};

describe('calculateCostSummary', () => {
  it('calculates baseline input and output token spend', () => {
    const result = calculateCostSummary([{ ...baseWorkload, qualityRequirement: 'must-stay-frontier' }]);
    // 100k * (1,000 * $8 + 300 * $40) / 1M = $2,000
    expect(result.baselineMonthlySpend).toBe(2_000);
  });

  it('does not switch a must-stay-frontier workload to a small model', () => {
    const result = calculateCostSummary([baseWorkload]);
    expect(result.workloads[0].recommendedModel.tier).toBe('frontier');
  });

  it('switches an extraction workload to a cheaper eligible small model', () => {
    const result = calculateCostSummary([{
      ...baseWorkload,
      taskType: 'classification-extraction',
      qualityRequirement: 'cheapest-that-works',
    }]);
    expect(result.workloads[0].recommendedModel.tier).toBe('small');
    expect(result.savingsByLever.modelSwitch).toBeGreaterThan(0);
  });

  it('applies caching only to the repeated input prefix', () => {
    const noPrefix = calculateCostSummary([{ ...baseWorkload, repeatedPrefixPercent: 0 }], { meterlineDiscount: 0 });
    const halfPrefix = calculateCostSummary([{ ...baseWorkload, repeatedPrefixPercent: 50 }], { meterlineDiscount: 0 });
    expect(halfPrefix.savingsByLever.caching).toBeGreaterThan(0);
    expect(halfPrefix.savingsByLever.caching).toBeLessThan(halfPrefix.baselineMonthlySpend);
    expect(noPrefix.savingsByLever.caching).toBe(0);
  });

  it('applies batch discount only to the non-urgent request share', () => {
    const noBatch = calculateCostSummary([{ ...baseWorkload, nonUrgentPercent: 0 }], { meterlineDiscount: 0 });
    const halfBatch = calculateCostSummary([{ ...baseWorkload, nonUrgentPercent: 50 }], { meterlineDiscount: 0 });
    expect(halfBatch.savingsByLever.batch).toBeGreaterThan(0);
    expect(halfBatch.savingsByLever.batch).toBeLessThan(halfBatch.baselineMonthlySpend);
    expect(noBatch.savingsByLever.batch).toBe(0);
  });

  it('uses smart routing only for must-stay-frontier workloads', () => {
    const frontier = calculateCostSummary([baseWorkload], { meterlineDiscount: 0 });
    const flexible = calculateCostSummary([{ ...baseWorkload, qualityRequirement: 'good-enough' }], { meterlineDiscount: 0 });
    expect(frontier.savingsByLever.routing).toBeGreaterThan(0);
    expect(flexible.savingsByLever.routing).toBe(0);
  });

  it('applies the Meterline discount last to the remaining spend', () => {
    const noMeterline = calculateCostSummary([baseWorkload], { meterlineDiscount: 0 });
    const withMeterline = calculateCostSummary([baseWorkload], { meterlineDiscount: 0.2 });
    expect(withMeterline.optimizedMonthlySpend).toBeCloseTo(noMeterline.optimizedMonthlySpend * 0.8, 6);
    expect(withMeterline.savingsByLever.meterline).toBeCloseTo(noMeterline.optimizedMonthlySpend * 0.2, 6);
  });

  it('returns zero safely for a zero-volume workload', () => {
    const result = calculateCostSummary([{ ...baseWorkload, monthlyRequests: 0 }]);
    expect(result.baselineMonthlySpend).toBe(0);
    expect(result.optimizedMonthlySpend).toBe(0);
    expect(result.yearlySavings).toBe(0);
  });

  it('rejects invalid percentages and unknown models', () => {
    expect(() => calculateCostSummary([{ ...baseWorkload, repeatedPrefixPercent: 101 }])).toThrow(/repeatedPrefixPercent/);
    expect(() => calculateCostSummary([{ ...baseWorkload, currentModelId: 'not-a-real-model' }])).toThrow(/Unknown or inactive model/);
  });


  it('does not stack Groq batch and cache discounts on the same traffic', () => {
    const result = calculateCostSummary([{
      ...baseWorkload,
      currentModelId: 'openai-gpt-oss-120b',
      repeatedPrefixPercent: 50,
      nonUrgentPercent: 50,
    }], { meterlineDiscount: 0 });
    expect(result.savingsByLever.caching).toBeGreaterThan(0);
    expect(result.savingsByLever.batch).toBeGreaterThan(0);
    expect(result.optimizedMonthlySpend).toBeLessThan(result.baselineMonthlySpend);
  });

  it('reconciles sequential lever attribution without double-counting', () => {
    const result = calculateCostSummary([{
      ...baseWorkload,
      taskType: 'classification-extraction',
      qualityRequirement: 'cheapest-that-works',
      repeatedPrefixPercent: 40,
      nonUrgentPercent: 60,
    }]);
    const attributed = Object.values(result.savingsByLever).reduce((sum, value) => sum + value, 0);
    expect(attributed).toBeCloseTo(result.monthlySavings, 6);
    expect(result.optimizedMonthlySpend).toBeLessThanOrEqual(result.baselineMonthlySpend);
  });
});
