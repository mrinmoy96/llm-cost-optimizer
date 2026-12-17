export interface ApiRequest {
  method?: string;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
  query?: Record<string, string | string[] | undefined>;
}
export interface ApiResponse {
  status(code: number): ApiResponse;
  json(payload: unknown): void;
  send(body: string): void;
  setHeader(name: string, value: string): void;
}

export function getClientIp(req: ApiRequest): string {
  // On Vercel, x-forwarded-for is supplied by the platform. Use the first address only.
  const forwarded = req.headers['x-forwarded-for'];
  const value = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const ip = value?.split(',')[0]?.trim() || req.socket?.remoteAddress;
  return (ip || 'unknown').slice(0, 80);
}
