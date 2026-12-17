import type { WorkloadInput } from '../domain/types';

export interface SavedReportResponse {
  report: { id: string; createdAt: string };
  summary: {
    baselineMonthlySpend: number;
    optimizedMonthlySpend: number;
    monthlySavings: number;
    yearlySavings: number;
  };
}

async function readResponse<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({})) as { message?: string };
  if (!response.ok) throw new Error(payload.message || 'The request could not be completed.');
  return payload as T;
}

export async function saveReport(reportName: string, workloads: WorkloadInput[]): Promise<SavedReportResponse> {
  const response = await fetch('/api/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reportName, workloads }),
  });
  return readResponse<SavedReportResponse>(response);
}

export async function createReportShare(reportId: string): Promise<{ shareUrl: string }> {
  const response = await fetch(`/api/reports/${encodeURIComponent(reportId)}/share`, { method: 'POST' });
  return readResponse<{ shareUrl: string }>(response);
}

export async function emailReport(reportId: string, email: string): Promise<{ status: string; message: string }> {
  const response = await fetch(`/api/reports/${encodeURIComponent(reportId)}/email`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }),
  });
  return readResponse<{ status: string; message: string }>(response);
}

export async function submitLead(input: {
  reportId: string; name: string; email: string; companyName: string; message?: string; consent: true;
}): Promise<{ status: string; message: string }> {
  const response = await fetch('/api/leads', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  });
  return readResponse<{ status: string; message: string }>(response);
}
