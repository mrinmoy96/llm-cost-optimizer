import { z } from 'zod';

export const workloadExtractionSchema = z.object({
  workloadName: z.string().min(1).max(100),
  provider: z.enum(['openai', 'anthropic', 'google', 'mistral', 'deepseek', 'groq']).nullable(),
  model: z.string().max(120).nullable(),
  monthlyRequests: z.number().int().positive().nullable(),
  avgInputTokens: z.number().int().positive().nullable(),
  avgOutputTokens: z.number().int().positive().nullable(),
  taskType: z.enum(['support', 'coding', 'classification', 'extraction', 'summarization', 'reasoning', 'other']).nullable(),
  qualityRequirement: z.enum(['economy', 'balanced', 'must_stay_top_tier']).nullable(),
  repeatedPromptPercentage: z.number().min(0).max(100).nullable(),
  nonUrgentPercentage: z.number().min(0).max(100).nullable(),
  fieldSources: z.object({
    provider: z.enum(['explicit', 'estimated', 'missing']),
    model: z.enum(['explicit', 'estimated', 'missing']),
    monthlyRequests: z.enum(['explicit', 'estimated', 'missing']),
    avgInputTokens: z.enum(['explicit', 'estimated', 'missing']),
    avgOutputTokens: z.enum(['explicit', 'estimated', 'missing']),
    taskType: z.enum(['explicit', 'estimated', 'missing']),
    qualityRequirement: z.enum(['explicit', 'estimated', 'missing']),
    repeatedPromptPercentage: z.enum(['explicit', 'estimated', 'missing']),
    nonUrgentPercentage: z.enum(['explicit', 'estimated', 'missing']),
  }),
  missingFields: z.array(z.string()).max(12),
  clarificationQuestion: z.string().max(300).nullable(),
});

export const extractionRequestSchema = z.object({
  description: z.string().trim().min(12, 'Please describe the workload in more detail.').max(1500, 'Description must be 1,500 characters or fewer.'),
});

export type WorkloadExtraction = z.infer<typeof workloadExtractionSchema>;
export type ExtractionRequest = z.infer<typeof extractionRequestSchema>;

export const groqJsonSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    workloadName: { type: 'string' },
    provider: { type: ['string', 'null'], enum: ['openai', 'anthropic', 'google', 'mistral', 'deepseek', 'groq', null] },
    model: { type: ['string', 'null'] },
    monthlyRequests: { type: ['integer', 'null'] },
    avgInputTokens: { type: ['integer', 'null'] },
    avgOutputTokens: { type: ['integer', 'null'] },
    taskType: { type: ['string', 'null'], enum: ['support', 'coding', 'classification', 'extraction', 'summarization', 'reasoning', 'other', null] },
    qualityRequirement: { type: ['string', 'null'], enum: ['economy', 'balanced', 'must_stay_top_tier', null] },
    repeatedPromptPercentage: { type: ['number', 'null'] },
    nonUrgentPercentage: { type: ['number', 'null'] },
    fieldSources: {
      type: 'object', additionalProperties: false,
      properties: Object.fromEntries(['provider','model','monthlyRequests','avgInputTokens','avgOutputTokens','taskType','qualityRequirement','repeatedPromptPercentage','nonUrgentPercentage'].map((key) => [key, { type: 'string', enum: ['explicit','estimated','missing'] }])),
      required: ['provider','model','monthlyRequests','avgInputTokens','avgOutputTokens','taskType','qualityRequirement','repeatedPromptPercentage','nonUrgentPercentage'],
    },
    missingFields: { type: 'array', items: { type: 'string' } },
    clarificationQuestion: { type: ['string', 'null'] },
  },
  required: ['workloadName','provider','model','monthlyRequests','avgInputTokens','avgOutputTokens','taskType','qualityRequirement','repeatedPromptPercentage','nonUrgentPercentage','fieldSources','missingFields','clarificationQuestion'],
} as const;
