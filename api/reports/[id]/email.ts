import type { ApiRequest, ApiResponse } from '../../lib/http.js';
import { getClientIp } from '../../lib/http.js';
import { dbInsert, dbSelect, dbSelectOne } from '../../lib/database.js';
import { sendReportEmailSchema } from '../../lib/reportSchemas.js';
import { enforceActionLimit } from '../../lib/actionLimiter.js';
import type { DbReport, DbWorkload } from '../../lib/reportAccess.js';

interface EmailRequest extends ApiRequest { query?: Record<string, string | string[] | undefined>; }
const HTML_ESCAPE: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => HTML_ESCAPE[char] || char);
const money = (value: number | string) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(value));

export default async function handler(req: EmailRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' }); }
  const idValue = req.query?.id;
  const id = Array.isArray(idValue) ? idValue[0] : idValue;
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: 'INVALID_REPORT_ID', message: 'A valid report ID is required.' });
  const parsed = sendReportEmailSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'INVALID_EMAIL', message: parsed.error.issues[0]?.message || 'Enter a valid recipient email.' });

  try {
    const limit = await enforceActionLimit('report-email', getClientIp(req), 5, 60 * 60);
    if (!limit.allowed) return res.status(429).json({ error: 'EMAIL_RATE_LIMIT', message: 'You can send up to five report emails per hour from this network.' });
    const report = await dbSelectOne<DbReport>('reports', { id: `eq.${id}` });
    if (!report) return res.status(404).json({ error: 'REPORT_NOT_FOUND', message: 'This report could not be found.' });
    const workloads = await dbSelect<DbWorkload>('workloads', { report_id: `eq.${id}`, order: 'position.asc' });
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;
    if (!apiKey || !from) return res.status(503).json({ error: 'EMAIL_NOT_CONFIGURED', message: 'Configure RESEND_API_KEY and RESEND_FROM_EMAIL on the server.' });

    const rows = workloads.map((item) => `<tr><td>${escapeHtml(item.title)}</td><td>${escapeHtml(item.current_model_name)}</td><td>${escapeHtml(item.recommended_model_name)}</td><td>${money(item.monthly_savings)}</td></tr>`).join('');
    const html = `<!doctype html><html><body style="margin:0;background:#f4f7fb;font-family:Arial,sans-serif;color:#17243a"><div style="max-width:680px;margin:32px auto;background:#fff;padding:32px;border-radius:16px"><p style="color:#148f83;font-weight:bold;letter-spacing:2px">TOKENWISE BY METERLINE</p><h1>${escapeHtml(report.report_name)}</h1><p>Your AI cost optimization estimate is ready.</p><div style="display:flex;gap:16px"><div><small>Current monthly spend</small><h2>${money(report.baseline_monthly_spend)}</h2></div><div><small>Potential monthly savings</small><h2 style="color:#108b78">${money(report.monthly_savings)}</h2></div></div><p>Optimized monthly spend: <b>${money(report.optimized_monthly_spend)}</b><br/>Annualized savings: <b>${money(report.yearly_savings)}</b></p><table style="width:100%;border-collapse:collapse"><thead><tr><th align="left">Workload</th><th align="left">Current</th><th align="left">Recommended</th><th align="left">Saved/mo</th></tr></thead><tbody>${rows}</tbody></table><p style="color:#66748a;font-size:12px;margin-top:28px">This is an indicative estimate based on the model catalog snapshot and stated assumptions. Validate pricing, quality and traffic before changing production workloads.</p></div></body></html>`;
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [parsed.data.email], subject: `Your TokenWise report: ${report.report_name}`, html }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return res.status(502).json({ error: 'EMAIL_PROVIDER_FAILED', message: 'The email provider could not accept this message. Check your sending domain and Resend logs.' });
    const delivery = await response.json() as { id?: string };
    await dbInsert('email_delivery_logs', { report_id: id, recipient_email: parsed.data.email, provider_message_id: delivery.id || null, status: 'accepted' }).catch(() => undefined);
    return res.status(200).json({ status: 'accepted', message: 'The report email was accepted by Resend.' });
  } catch (error) {
    if (error instanceof Error && error.message === 'SHARED_STORE_NOT_CONFIGURED') return res.status(503).json({ error: 'RATE_LIMIT_STORE_UNAVAILABLE', message: 'Email sending is paused because the shared rate-limit store is unavailable.' });
    if (error instanceof Error && error.message.startsWith('SHARED_STORE_ERROR')) return res.status(503).json({ error: 'RATE_LIMIT_STORE_UNAVAILABLE', message: 'Email sending is temporarily unavailable.' });
    if (error instanceof Error && error.message.startsWith('DATABASE_')) return res.status(503).json({ error: 'DATABASE_UNAVAILABLE', message: 'The saved report could not be loaded.' });
    return res.status(502).json({ error: 'EMAIL_SEND_FAILED', message: 'Could not send the report email.' });
  }
}
