import { runLua } from './redisStore.js';

const LIMIT = 10;
const WINDOW_SECONDS = 60 * 60;
const SCRIPT = `
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - window * 1000)
local count = redis.call('ZCARD', KEYS[1])
if count >= tonumber(ARGV[3]) then
  local oldest = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
  local reset = 0
  if oldest[2] then reset = math.max(0, math.ceil((tonumber(oldest[2]) + window * 1000 - now) / 1000)) end
  return {0, count, reset}
end
redis.call('ZADD', KEYS[1], now, ARGV[4])
redis.call('EXPIRE', KEYS[1], window + 60)
return {1, count + 1, window}
`;

export async function enforceHourlyLimit(ip: string): Promise<{ allowed: boolean; remaining: number; resetInSeconds: number }> {
  const key = `tokenwise:extract:rolling-hour:${ip}`;
  const nonce = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const [allowed, count, reset] = await runLua<[number, number, number]>(SCRIPT, [key], [Date.now(), WINDOW_SECONDS, LIMIT, nonce]);
  return { allowed: allowed === 1, remaining: Math.max(0, LIMIT - count), resetInSeconds: Math.max(0, reset) };
}
