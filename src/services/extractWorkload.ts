/** Frontend-safe client. It contains no provider key and can be used by the Day 4 React form. */
export interface ExtractWorkloadResponse {
  data: {
    workloadName: string;
    provider: string | null;
    model: string | null;
    monthlyRequests: number | null;
    avgInputTokens: number | null;
    avgOutputTokens: number | null;
    taskType: string | null;
    qualityRequirement: string | null;
    repeatedPromptPercentage: number | null;
    nonUrgentPercentage: number | null;
    fieldSources: Record<string, 'explicit' | 'estimated' | 'missing'>;
    missingFields: string[];
    clarificationQuestion: string | null;
  };
  meta: { model: string; usage: { promptTokens: number; completionTokens: number }; remainingHourlyRequests: number; budgetLimitUsd: number };
}

export async function extractWorkloadFromDescription(description: string): Promise<ExtractWorkloadResponse> {
  const response = await fetch('/api/extract-workload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message || 'Could not analyze this workload.');
  return payload as ExtractWorkloadResponse;
}
