import { createHash } from 'node:crypto';
import { dbSelectOne, dbSelect } from './database.js';

export interface DbReport {
  id: string;
  report_name: string;
  baseline_monthly_spend: number | string;
  optimized_monthly_spend: number | string;
  monthly_savings: number | string;
  yearly_savings: number | string;
  cost_summary: Record<string, unknown>;
  created_at: string;
}
export interface DbWorkload {
  id: string;
  title: string;
  current_model_name: string;
  recommended_model_name: string;
  monthly_savings: number | string;
  baseline_monthly_cost: number | string;
  optimized_monthly_cost: number | string;
}
interface DbShare { id: string; report_id: string; revoked_at: string | null; expires_at: string | null; }

export interface PublicReport {
  title: string;
  createdAt: string;
  baselineMonthlySpend: number;
  optimizedMonthlySpend: number;
  monthlySavings: number;
  yearlySavings: number;
  workloads: Array<{ title: string; currentModel: string; recommendedModel: string; monthlySavings: number }>;
}

export function hashShareToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function getPublicReportByToken(token: string): Promise<PublicReport | null> {
  if (!/^[A-Za-z0-9_-]{32,100}$/.test(token)) return null;
  const share = await dbSelectOne<DbShare>('report_shares', {
    token_hash: `eq.${hashShareToken(token)}`,
    revoked_at: 'is.null',
  });
  if (!share || (share.expires_at && new Date(share.expires_at).getTime() < Date.now())) return null;
  const report = await dbSelectOne<DbReport>('reports', { id: `eq.${share.report_id}` });
  if (!report) return null;
  const workloads = await dbSelect<DbWorkload>('workloads', { report_id: `eq.${report.id}`, order: 'position.asc' });
  // Explicit allowlist: company name, email, lead notes, and internal IDs never leave the server.
  return {
    title: report.report_name,
    createdAt: report.created_at,
    baselineMonthlySpend: Number(report.baseline_monthly_spend),
    optimizedMonthlySpend: Number(report.optimized_monthly_spend),
    monthlySavings: Number(report.monthly_savings),
    yearlySavings: Number(report.yearly_savings),
    workloads: workloads.map((item) => ({
      title: item.title,
      currentModel: item.current_model_name,
      recommendedModel: item.recommended_model_name,
      monthlySavings: Number(item.monthly_savings),
    })),
  };
}
