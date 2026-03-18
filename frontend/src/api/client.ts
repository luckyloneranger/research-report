const API_URL = import.meta.env.VITE_API_URL;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }
  return response.json();
}

export const api = {
  // Research
  createResearch: (data: { topic: string; context?: string }) =>
    request<any>("/research/", { method: "POST", body: JSON.stringify(data) }),
  listResearch: () => request<any[]>("/research/"),
  getResearch: (id: string) => request<any>(`/research/${id}`),
  retryResearch: (id: string) =>
    request<any>(`/research/${id}/retry`, { method: "POST" }),

  // Reports
  listReports: (params?: Record<string, string>) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return request<any[]>(`/reports/${query}`);
  },
  getReport: (id: string) => request<any>(`/reports/${id}`),
  updateReport: (id: string, data: any) =>
    request<any>(`/reports/${id}`, { method: "PATCH", body: JSON.stringify(data) }),

  // Opportunities
  listOpportunities: (params?: Record<string, string>) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return request<any[]>(`/opportunities/${query}`);
  },
  getOpportunity: (id: string) => request<any>(`/opportunities/${id}`),
  updateOpportunity: (id: string, data: any) =>
    request<any>(`/opportunities/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  bulkUpdateOpportunities: (ids: string[], data: any) =>
    request<any>("/opportunities/bulk-update", {
      method: "POST",
      body: JSON.stringify({ opp_ids: ids, ...data }),
    }),

  // SSE
  researchEvents: (jobId: string) =>
    new EventSource(`${API_URL}/events/research/${jobId}`),
};
