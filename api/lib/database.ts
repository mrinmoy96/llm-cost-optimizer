/** Server-only Supabase PostgREST client. Never import this file from src/. */
interface SupabaseConfig {
  url: string;
  key: string;
}

function getConfig(): SupabaseConfig {
  const url = process.env.SUPABASE_URL;
  // Supabase recommends secret keys for server-side access. The legacy service-role
  // name is accepted to make existing projects easier to configure.
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('DATABASE_NOT_CONFIGURED');
  return { url: url.replace(/\/$/, ''), key };
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { url, key } = getConfig();
  const authHeaders: Record<string, string> = {
    apikey: key,
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined || {}),
  };
  // New sb_secret_* keys are API keys, not JWTs: send them only as `apikey`.
  // The legacy service_role key is a JWT and also needs the Bearer header.
  if (key.startsWith('eyJ')) authHeaders.Authorization = `Bearer ${key}`;
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: authHeaders,
    signal: init.signal || AbortSignal.timeout(8_000),
  });
  const body = await response.text();
  if (!response.ok) {
    // Do not return Postgres details, SQL, or credentials to the browser.
    throw new Error(`DATABASE_REQUEST_FAILED:${response.status}`);
  }
  if (!body) return undefined as T;
  try { return JSON.parse(body) as T; }
  catch { throw new Error('DATABASE_INVALID_RESPONSE'); }
}

export async function dbInsert<T>(table: string, rows: unknown): Promise<T> {
  return request<T>(table, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(rows),
  });
}

export async function dbSelect<T>(table: string, query: Record<string, string>): Promise<T[]> {
  const params = new URLSearchParams({ select: '*', ...query });
  return request<T[]>(`${table}?${params.toString()}`, { method: 'GET' });
}

export async function dbSelectOne<T>(table: string, query: Record<string, string>): Promise<T | null> {
  const rows = await dbSelect<T>(table, query);
  return rows[0] ?? null;
}

export async function dbDelete(table: string, query: Record<string, string>): Promise<void> {
  const params = new URLSearchParams(query);
  await request<void>(`${table}?${params.toString()}`, { method: 'DELETE' });
}

export function isDatabaseError(error: unknown): boolean {
  return error instanceof Error && (error.message.startsWith('DATABASE_') || error.message.startsWith('DATABASE'));
}
