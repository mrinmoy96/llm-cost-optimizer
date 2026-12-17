import type { ApiRequest, ApiResponse } from '../lib/http.js';
import { calculateCostSummary } from '../../src/domain/costEngine.js';
import { createReportSchema } from '../lib/reportSchemas.js';
import { dbDelete, dbInsert } from '../lib/database.js';

function fail(res: ApiResponse, status: number, error: string, message: string) {
  return res.status(status).json({ error, message });
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return fail(res, 405, 'METHOD_NOT_ALLOWED', 'Use POST to save a report.');
  }

  const parsed = createReportSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'INVALID_REPORT', parsed.error.issues[0]?.message || 'Report data is invalid.');

  // The server recalculates the report. Client-supplied cost totals are never trusted.
  let summary;
  try { summary = calculateCostSummary(parsed.data.workloads); }
  catch (error) { return fail(res, 400, 'CALCULATION_FAILED', error instanceof Error ? error.message : 'Could not calculate this report.'); }

  let reportId: string | undefined;
  try {
    const inserted = await dbInsert<Array<{ id: string; created_at: string }>>('reports', {
      report_name: parsed.data.reportName,
      baseline_monthly_spend: summary.baselineMonthlySpend,
      optimized_monthly_spend: summary.optimizedMonthlySpend,
      monthly_savings: summary.monthlySavings,
      yearly_savings: summary.yearlySavings,
      cost_summary: summary,
      created_at: new Date().toISOString(),
    });
    reportId = inserted[0]?.id;
    if (!reportId) throw new Error('DATABASE_EMPTY_INSERT_RESULT');

    const workloadRows = parsed.data.workloads.map((input, position) => {
      const result = summary.workloads.find((item) => item.workloadId === input.id);
      if (!result) throw new Error('REPORT_WORKLOAD_MISMATCH');
      return {
        report_id: reportId,
        workload_key: input.id,
        position,
        title: input.title,
        current_model_id: input.currentModelId,
        current_model_name: result.currentModel.name,
        recommended_model_name: result.recommendedModel.name,
        monthly_requests: input.monthlyRequests,
        average_input_tokens: input.averageInputTokens,
        average_output_tokens: input.averageOutputTokens,
        task_type: input.taskType,
        quality_requirement: input.qualityRequirement,
        repeated_prefix_percent: input.repeatedPrefixPercent,
        non_urgent_percent: input.nonUrgentPercent,
        baseline_monthly_cost: result.baselineMonthlyCost,
        optimized_monthly_cost: result.optimizedMonthlyCost,
        monthly_savings: result.monthlySavings,
        cost_result: result,
      };
    });
    await dbInsert('workloads', workloadRows);
    return res.status(201).json({ report: { id: reportId, createdAt: inserted[0].created_at }, summary });
  } catch (error) {
    if (reportId) await dbDelete('reports', { id: `eq.${reportId}` }).catch(() => undefined);
    const message = error instanceof Error ? error.message : '';
    if (message === 'DATABASE_NOT_CONFIGURED') return fail(res, 503, 'DATABASE_NOT_CONFIGURED', 'Add the Supabase server environment variables before saving reports.');
    if (message.startsWith('DATABASE_')) return fail(res, 503, 'DATABASE_UNAVAILABLE', 'The report could not be saved. Check the database migration and server configuration.');
    return fail(res, 500, 'REPORT_SAVE_FAILED', 'The report could not be saved. Please try again.');
  }
}
