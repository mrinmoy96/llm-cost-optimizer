import { z } from 'zod';

export const workloadInputSchema = z.object({
  id: z.string().min(1).max(120),
  title: z.string().trim().min(1).max(120),
  currentModelId: z.string().min(1).max(120),
  monthlyRequests: z.number().finite().int().min(0).max(10_000_000_000),
  averageInputTokens: z.number().finite().int().min(0).max(10_000_000),
  averageOutputTokens: z.number().finite().int().min(0).max(10_000_000),
  taskType: z.enum(['chat', 'classification-extraction', 'summarization', 'code-generation', 'rag-qa', 'agentic-multistep']),
  qualityRequirement: z.enum(['must-stay-frontier', 'good-enough', 'cheapest-that-works']),
  repeatedPrefixPercent: z.number().finite().min(0).max(100),
  nonUrgentPercent: z.number().finite().min(0).max(100),
}).strict();

export const createReportSchema = z.object({
  reportName: z.string().trim().min(1).max(120),
  workloads: z.array(workloadInputSchema).min(1).max(100),
}).strict();

export const sendReportEmailSchema = z.object({
  email: z.string().trim().email().max(254),
}).strict();

export const createLeadSchema = z.object({
  reportId: z.string().uuid(),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  companyName: z.string().trim().min(1).max(120),
  message: z.string().trim().max(1000).optional().default(''),
  consent: z.literal(true),
}).strict();

export type CreateReportInput = z.infer<typeof createReportSchema>;
export type ReportWorkloadInput = z.infer<typeof workloadInputSchema>;
