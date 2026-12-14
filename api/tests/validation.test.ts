import { describe, expect, it } from 'vitest';
import { extractionRequestSchema, workloadExtractionSchema } from '../lib/validation.js';

const validExtraction = {
  workloadName: 'Customer support', provider: 'groq', model: null,
  monthlyRequests: 100000, avgInputTokens: 1000, avgOutputTokens: 300,
  taskType: 'support', qualityRequirement: null,
  repeatedPromptPercentage: null, nonUrgentPercentage: null,
  fieldSources: { provider: 'explicit', model: 'missing', monthlyRequests: 'explicit', avgInputTokens: 'explicit', avgOutputTokens: 'explicit', taskType: 'estimated', qualityRequirement: 'missing', repeatedPromptPercentage: 'missing', nonUrgentPercentage: 'missing' },
  missingFields: ['model', 'qualityRequirement', 'repeatedPromptPercentage', 'nonUrgentPercentage'],
  clarificationQuestion: 'Which model do you currently use?',
};

describe('extraction input validation', () => {
  it('accepts a useful description', () => expect(extractionRequestSchema.safeParse({ description: 'We handle customer support with 100 requests every month.' }).success).toBe(true));
  it('rejects descriptions over 1,500 characters', () => expect(extractionRequestSchema.safeParse({ description: 'a'.repeat(1501) }).success).toBe(false));
  it('rejects descriptions that are too short', () => expect(extractionRequestSchema.safeParse({ description: 'hello' }).success).toBe(false));
});

describe('workload output validation', () => {
  it('accepts a complete structured extraction with explicit missing values', () => expect(workloadExtractionSchema.safeParse(validExtraction).success).toBe(true));
  it('accepts null when a workload fact was not provided', () => expect(workloadExtractionSchema.safeParse({ ...validExtraction, model: null, monthlyRequests: null, avgInputTokens: null, avgOutputTokens: null }).success).toBe(true));
  it('rejects negative request volume', () => expect(workloadExtractionSchema.safeParse({ ...validExtraction, monthlyRequests: -1 }).success).toBe(false));
  it('rejects percentages above 100', () => expect(workloadExtractionSchema.safeParse({ ...validExtraction, repeatedPromptPercentage: 101 }).success).toBe(false));
  it('rejects an unsupported provider', () => expect(workloadExtractionSchema.safeParse({ ...validExtraction, provider: 'unknown' }).success).toBe(false));
  it('requires field provenance so estimated values can be reviewed', () => expect(workloadExtractionSchema.safeParse({ ...validExtraction, fieldSources: undefined }).success).toBe(false));
});
