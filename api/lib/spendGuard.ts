import { runLua } from './redisStore.js';

export const DAILY_SPEND_LIMIT_USD = 4.5;
const WINDOW_MS = 24 * 60 * 60 * 1000;
const SCRIPT = `
local now = tonumber(ARGV[1])
local windowStart = now - tonumber(ARGV[2])
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', windowStart)
local rows = redis.call('ZRANGE', KEYS[1], 0, -1, 'WITHSCORES')
local total = 0
for i = 1, #rows, 2 do
  local amount = redis.call('HGET', KEYS[2], rows[i])
  if amount then total = total + tonumber(amount) end
end
local reserve = tonumber(ARGV[3])
local limit = tonumber(ARGV[4])
if total + reserve > limit then return {0, total} end
redis.call('ZADD', KEYS[1], now, ARGV[5])
redis.call('HSET', KEYS[2], ARGV[5], reserve)
redis.call('PEXPIRE', KEYS[1], tonumber(ARGV[2]) + 60000)
redis.call('PEXPIRE', KEYS[2], tonumber(ARGV[2]) + 60000)
return {1, total + reserve}
`;
const RELEASE_SCRIPT = `
local amount = redis.call('HGET', KEYS[2], ARGV[1])
if amount then
  redis.call('ZREM', KEYS[1], ARGV[1])
  redis.call('HDEL', KEYS[2], ARGV[1])
end
return 1
`;
const SETTLE_SCRIPT = `
local old = redis.call('HGET', KEYS[2], ARGV[1])
if old then
  redis.call('ZADD', KEYS[1], ARGV[2], ARGV[1])
  redis.call('HSET', KEYS[2], ARGV[1], ARGV[3])
end
return 1
`;
const TOTAL_SCRIPT = `
local now = tonumber(ARGV[1])
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - tonumber(ARGV[2]))
local rows = redis.call('ZRANGE', KEYS[1], 0, -1, 'WITHSCORES')
local total = 0
for i = 1, #rows, 2 do
  local amount = redis.call('HGET', KEYS[2], rows[i])
  if amount then total = total + tonumber(amount) end
end
return total
`;

function requestCostUsd(promptTokens: number, completionTokens: number): number {
  if (process.env.OPENAI_API_KEY) {
    const inputRate = Number(process.env.OPENAI_INPUT_USD_PER_MILLION || 0.15);
    const outputRate = Number(process.env.OPENAI_OUTPUT_USD_PER_MILLION || 0.60);
    return (promptTokens * inputRate + completionTokens * outputRate) / 1_000_000;
  }
  const inputRate = Number(process.env.GROQ_INPUT_USD_PER_MILLION || 0);
  const outputRate = Number(process.env.GROQ_OUTPUT_USD_PER_MILLION || 0);
  return (promptTokens * inputRate + completionTokens * outputRate) / 1_000_000;
}

export async function reserveAiBudget(reservationId: string, estimatedPromptTokens: number): Promise<{ allowed: boolean; currentSpendUsd: number; reservedUsd: number }> {
  const estimatedOutputTokens = Number(process.env.AI_MAX_OUTPUT_TOKENS || 900);
  const reserve = requestCostUsd(estimatedPromptTokens, estimatedOutputTokens);
  const [allowed, total] = await runLua<[number, number]>(SCRIPT,
    ['tokenwise:ai-spend:rolling24h', 'tokenwise:ai-spend:reservations'],
    [Date.now(), WINDOW_MS, reserve, DAILY_SPEND_LIMIT_USD, reservationId]);
  return { allowed: allowed === 1, currentSpendUsd: Number(total), reservedUsd: reserve };
}

export async function settleAiBudget(reservationId: string, promptTokens: number, completionTokens: number): Promise<void> {
  const actual = requestCostUsd(promptTokens, completionTokens);
  await runLua(SETTLE_SCRIPT,
    ['tokenwise:ai-spend:rolling24h', 'tokenwise:ai-spend:reservations'],
    [reservationId, Date.now(), actual]);
}

export async function releaseAiBudget(reservationId: string): Promise<void> {
  await runLua(RELEASE_SCRIPT,
    ['tokenwise:ai-spend:rolling24h', 'tokenwise:ai-spend:reservations'], [reservationId]);
}

export async function getRollingSpendUsd(): Promise<number> {
  return Number(await runLua<number>(TOTAL_SCRIPT, ['tokenwise:ai-spend:rolling24h', 'tokenwise:ai-spend:reservations'], [Date.now(), WINDOW_MS]));
}
