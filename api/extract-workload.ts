import type { ApiRequest, ApiResponse } from './lib/http.js';
import { getClientIp } from './lib/http.js';
import { extractWorkload } from './lib/aiExtractor.js';
import { extractionRequestSchema } from './lib/validation.js';
import { enforceHourlyLimit } from './lib/rateLimiter.js';
import { getRollingSpendUsd, releaseAiBudget, reserveAiBudget, settleAiBudget } from './lib/spendGuard.js';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'UNKNOWN_ERROR';
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Vary', 'Origin');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
  }

  const parsed = extractionRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'INVALID_INPUT', message: parsed.error.issues[0]?.message || 'Invalid request.' });
  }

  const ip = getClientIp(req);
  const reservationId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let reserved = false;

  try {
    // Shared Redis is mandatory: in-memory counters are unsafe across serverless instances.
    const rate = await enforceHourlyLimit(ip);
    res.setHeader('X-RateLimit-Limit', '10');
    res.setHeader('X-RateLimit-Remaining', String(rate.remaining));
    res.setHeader('X-RateLimit-Reset', String(rate.resetInSeconds));
    if (!rate.allowed) return res.status(429).json({ error: 'RATE_LIMIT_EXCEEDED', message: 'You can make up to 10 AI extraction requests per hour.' });

    const spend = await getRollingSpendUsd();
    if (spend >= 4.5) return res.status(503).json({ error: 'AI_BUDGET_EXHAUSTED', message: 'The AI helper is paused for budget protection. Manual workload entry remains available.' });

    const estimatedPromptTokens = Math.ceil(parsed.data.description.length / 3.5) + 650;
    const reservation = await reserveAiBudget(reservationId, estimatedPromptTokens);
    reserved = reservation.allowed;
    if (!reservation.allowed) return res.status(503).json({ error: 'AI_BUDGET_EXHAUSTED', message: 'The AI helper is paused for budget protection. Manual workload entry remains available.' });

    const result = await extractWorkload(parsed.data.description);
    await settleAiBudget(reservationId, result.usage.promptTokens, result.usage.completionTokens);
    reserved = false;

    return res.status(200).json({
      data: result.data,
      meta: { model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b', usage: result.usage, remainingHourlyRequests: rate.remaining, budgetLimitUsd: 4.5 },
    });
  } catch (error) {
    if (reserved) await releaseAiBudget(reservationId).catch(() => undefined);
    const message = errorMessage(error);
    if (message === 'AI_NOT_CONFIGURED') return res.status(503).json({ error: 'AI_NOT_CONFIGURED', message: 'AI is not configured. Manual workload entry is still available.' });
    if (message === 'SHARED_STORE_NOT_CONFIGURED' || message.startsWith('SHARED_STORE_ERROR')) return res.status(503).json({ error: 'SECURITY_STORE_UNAVAILABLE', message: 'AI extraction is temporarily unavailable because its shared security store is not configured.' });
    if (message === 'AI_PROVIDER_RATE_LIMIT') return res.status(503).json({ error: 'AI_PROVIDER_BUSY', message: 'The free AI provider is busy. Please try again later.' });
    return res.status(502).json({ error: 'AI_EXTRACTION_FAILED', message: 'The AI could not safely extract this workload. Please edit the fields manually or try a clearer description.' });
  }
}
