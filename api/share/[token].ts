import type { ApiRequest, ApiResponse } from '../lib/http.js';
import { getPublicReportByToken } from '../lib/reportAccess.js';

interface ShareRequest extends ApiRequest { query?: Record<string, string | string[] | undefined>; }
const HTML_ESCAPE: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => HTML_ESCAPE[char] || char);
const money = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
function origin() {
  if (process.env.APP_BASE_URL) return process.env.APP_BASE_URL.replace(/\/$/, '');
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'http://localhost:3000';
}

export default async function handler(req: ShareRequest, res: ApiResponse) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300');
  const tokenValue = req.query?.token;
  const token = Array.isArray(tokenValue) ? tokenValue[0] : tokenValue;
  if (req.method !== 'GET' || !token) return res.status(404).send('<!doctype html><title>Report unavailable</title><h1>Report unavailable</h1>');
  try {
    const report = await getPublicReportByToken(token);
    if (!report) return res.status(404).send('<!doctype html><title>Report unavailable</title><h1>This shared report is unavailable or has expired.</h1>');
    const base = origin();
    const pageUrl = `${base}/share/${encodeURIComponent(token)}`;
    const imageUrl = `${base}/api/report-og?token=${encodeURIComponent(token)}`;
    const description = `Estimated monthly savings of ${money(report.monthlySavings)} from AI API cost optimization.`;
    const workloadRows = report.workloads.map((item) => `<tr><td>${escapeHtml(item.title)}</td><td>${escapeHtml(item.currentModel)}</td><td>${escapeHtml(item.recommendedModel)}</td><td>${money(item.monthlySavings)}</td></tr>`).join('');
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(report.title)} · TokenWise</title><meta name="description" content="${escapeHtml(description)}"><meta name="robots" content="noindex,nofollow"><meta property="og:type" content="website"><meta property="og:title" content="${escapeHtml(report.title)}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:url" content="${escapeHtml(pageUrl)}"><meta property="og:image" content="${escapeHtml(imageUrl)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(report.title)}"><meta name="twitter:description" content="${escapeHtml(description)}"><meta name="twitter:image" content="${escapeHtml(imageUrl)}"><style>body{margin:0;background:#f4f7fb;color:#17243a;font:16px/1.5 Arial,sans-serif}.wrap{max-width:960px;margin:48px auto;padding:24px}.brand{letter-spacing:2px;color:#148f83;font-weight:700}.card{background:white;border:1px solid #e3eaf2;border-radius:20px;padding:32px;box-shadow:0 16px 50px #18324b12}.metrics{display:flex;gap:16px;flex-wrap:wrap}.metric{background:#f6f9fc;border-radius:12px;padding:18px;min-width:190px;flex:1}.metric strong{display:block;font-size:28px;margin-top:8px}.saved{color:#108b78}.table{width:100%;border-collapse:collapse;margin-top:28px}.table th,.table td{text-align:left;padding:12px;border-bottom:1px solid #e8edf3;font-size:14px}.note{color:#68778c;font-size:12px;margin-top:30px}</style></head><body><main class="wrap"><p class="brand">TOKENWISE BY METERLINE</p><section class="card"><h1>${escapeHtml(report.title)}</h1><p>Shared AI API cost optimization estimate</p><div class="metrics"><div class="metric">Current monthly spend<strong>${money(report.baselineMonthlySpend)}</strong></div><div class="metric">Potential monthly savings<strong class="saved">${money(report.monthlySavings)}</strong></div><div class="metric">Optimized monthly spend<strong>${money(report.optimizedMonthlySpend)}</strong></div><div class="metric">Annualized savings<strong>${money(report.yearlySavings)}</strong></div></div><h2>Workload summary</h2><table class="table"><thead><tr><th>Workload</th><th>Current model</th><th>Suggested model</th><th>Saved / month</th></tr></thead><tbody>${workloadRows}</tbody></table><p class="note">Indicative estimate only. Results use a model catalog snapshot and stated assumptions; validate provider pricing, model quality, and traffic patterns before production changes. Private contact details are not included in this public view.</p></section></main></body></html>`;
    return res.status(200).send(html);
  } catch {
    return res.status(503).send('<!doctype html><title>Report temporarily unavailable</title><h1>Report temporarily unavailable</h1>');
  }
}
