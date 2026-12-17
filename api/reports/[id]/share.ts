import { randomBytes } from 'node:crypto';
import type { ApiRequest, ApiResponse } from '../../lib/http.js';
import { dbInsert, dbSelectOne } from '../../lib/database.js';
import { hashShareToken } from '../../lib/reportAccess.js';

interface ReportRow { id: string; }
function getId(req: ApiRequest): string | undefined {
  const value = req.query?.id;
  return Array.isArray(value) ? value[0] : value;
}
function getOrigin(): string {
  const configured = process.env.APP_BASE_URL;
  if (configured) return configured.replace(/\/$/, '');
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'http://localhost:3000';
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
  }
  const id = getId(req);
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: 'INVALID_REPORT_ID', message: 'A valid report ID is required.' });
  try {
    const report = await dbSelectOne<ReportRow>('reports', { id: `eq.${id}` });
    if (!report) return res.status(404).json({ error: 'REPORT_NOT_FOUND', message: 'This report could not be found.' });
    const token = randomBytes(32).toString('base64url');
    await dbInsert('report_shares', { report_id: report.id, token_hash: hashShareToken(token) });
    const shareUrl = `${getOrigin()}/share/${token}`;
    return res.status(201).json({ shareUrl });
  } catch (error) {
    if (error instanceof Error && error.message === 'DATABASE_NOT_CONFIGURED') return res.status(503).json({ error: 'DATABASE_NOT_CONFIGURED', message: 'Configure Supabase before creating share links.' });
    return res.status(503).json({ error: 'SHARE_CREATE_FAILED', message: 'Could not create a share link. Check the database configuration.' });
  }
}
