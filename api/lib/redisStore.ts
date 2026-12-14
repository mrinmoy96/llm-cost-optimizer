/** Minimal Upstash Redis REST client. Shared Redis is required for serverless-safe limits. */
function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('SHARED_STORE_NOT_CONFIGURED');
  return { url: url.replace(/\/$/, ''), token };
}

export async function redisCommand<T>(command: unknown[]): Promise<T> {
  const { url, token } = redisConfig();
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error(`SHARED_STORE_ERROR:${response.status}`);
  const payload = await response.json() as { result?: T; error?: string };
  if (payload.error) throw new Error(`SHARED_STORE_ERROR:${payload.error}`);
  return payload.result as T;
}

export async function runLua<T>(script: string, keys: string[], args: (string | number)[]): Promise<T> {
  return redisCommand<T>(['EVAL', script, keys.length, ...keys, ...args.map(String)]);
}
