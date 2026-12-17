import { describe, expect, it } from 'vitest';
import { createLeadSchema, createReportSchema, workloadInputSchema } from '../lib/reportSchemas';

const workload = {
  id: 'w-1', title: 'Support assistant', currentModelId: 'gpt-4o', monthlyRequests: 1000,
  averageInputTokens: 500, averageOutputTokens: 100, taskType: 'chat',
  qualityRequirement: 'good-enough', repeatedPrefixPercent: 30, nonUrgentPercent: 10,
};

describe('Day 5 request validation', () => {
  it('accepts a valid workload', () => expect(workloadInputSchema.safeParse(workload).success).toBe(true));
  it('rejects a percentage outside 0..100', () => expect(workloadInputSchema.safeParse({ ...workload, nonUrgentPercent: 101 }).success).toBe(false));
  it('rejects a report without workloads', () => expect(createReportSchema.safeParse({ reportName: 'Q4 report', workloads: [] }).success).toBe(false));
  it('rejects an empty report title', () => expect(createReportSchema.safeParse({ reportName: '', workloads: [workload] }).success).toBe(false));
  it('requires explicit lead consent', () => expect(createLeadSchema.safeParse({ reportId: '7e0a81ce-8d26-44e1-92cb-cd0f9f2e9ff9', name: 'Alex Doe', email: 'alex@example.com', companyName: 'Example', consent: false }).success).toBe(false));
  it('accepts a consented lead with valid details', () => expect(createLeadSchema.safeParse({ reportId: '7e0a81ce-8d26-44e1-92cb-cd0f9f2e9ff9', name: 'Alex Doe', email: 'alex@example.com', companyName: 'Example', consent: true }).success).toBe(true));
});
