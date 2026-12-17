import type { ApiRequest, ApiResponse } from './lib/http.js';
import { getClientIp } from './lib/http.js';
import { dbInsert, dbSelectOne } from './lib/database.js';
import { createLeadSchema } from './lib/reportSchemas.js';
import { enforceActionLimit } from './lib/actionLimiter.js';

interface ReportLeadLookup { id: string; monthly_savings: number | string; }
export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' }); }
  const parsed = createLeadSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'INVALID_LEAD', message: parsed.error.issues[0]?.message || 'Please complete the required fields and consent.' });
  try {
    const limit = await enforceActionLimit('lead-capture', getClientIp(req), 3, 60 * 60);
    if (!limit.allowed) return res.status(429).json({ error: 'LEAD_RATE_LIMIT', message: 'Please try again later.' });
    const report = await dbSelectOne<ReportLeadLookup>('reports', { id: `eq.${parsed.data.reportId}` });
    if (!report) return res.status(404).json({ error: 'REPORT_NOT_FOUND', message: 'Save the report before requesting an enterprise review.' });
    await dbInsert('leads', {
      report_id: report.id,
      name: parsed.data.name,
      email: parsed.data.email,
      company_name: parsed.data.companyName,
      message: parsed.data.message,
      monthly_savings: Number(report.monthly_savings),
      consent: parsed.data.consent,
      source: 'tokenwise-results-cta',
    });
    return res.status(201).json({ status: 'received', message: 'Thanks. Your request has been recorded.' });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('SHARED_STORE')) return res.status(503).json({ error: 'RATE_LIMIT_STORE_UNAVAILABLE', message: 'Lead capture is temporarily unavailable.' });
    if (error instanceof Error && error.message.startsWith('DATABASE_')) return res.status(503).json({ error: 'DATABASE_UNAVAILABLE', message: 'Lead details could not be saved.' });
    return res.status(500).json({ error: 'LEAD_SAVE_FAILED', message: 'Could not save your request.' });
  }
}
