import type {
  ResearchJob,
  Report,
  ReportUpdate,
  Opportunity,
  OpportunityCreate,
  OpportunityUpdate,
  BulkUpdateRequest,
} from "../types";

const API_URL = import.meta.env.VITE_API_URL;

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!response.ok) {
    let message = `API error: ${response.status}`;
    try {
      const body = await response.json();
      if (body.detail) message = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } catch {
      // ignore parse errors
    }
    throw new Error(message);
  }
  return response.json();
}

async function requestList<T>(path: string): Promise<PaginatedResponse<T>> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok) {
    let message = `API error: ${response.status}`;
    try {
      const body = await response.json();
      if (body.detail) message = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } catch {
      // ignore parse errors
    }
    throw new Error(message);
  }
  const data = await response.json();
  const total = parseInt(response.headers.get("X-Total-Count") || "0", 10);
  return { data, total: total || data.length };
}

export const api = {
  // Research
  createResearch: (data: { topic: string; context?: string }) =>
    request<ResearchJob>("/research/", { method: "POST", body: JSON.stringify(data) }),
  listResearch: (params?: Record<string, string>): Promise<PaginatedResponse<ResearchJob>> => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return requestList<ResearchJob>(`/research/${query}`);
  },
  getResearch: (id: string) => request<ResearchJob>(`/research/${id}`),
  retryResearch: (id: string) =>
    request<ResearchJob>(`/research/${id}/retry`, { method: "POST" }),
  deleteResearch: (id: string) =>
    request<void>(`/research/${id}`, { method: "DELETE" }),

  // Reports
  listReports: (params?: Record<string, string>): Promise<PaginatedResponse<Report>> => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return requestList<Report>(`/reports/${query}`);
  },
  getReport: (id: string) => request<Report>(`/reports/${id}`),
  updateReport: (id: string, data: ReportUpdate) =>
    request<Report>(`/reports/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteReport: (id: string) =>
    request<void>(`/reports/${id}`, { method: "DELETE" }),
  exportReport: async (id: string, format: string = "md") => {
    const response = await fetch(`${API_URL}/reports/${id}/export?format=${format}`);
    if (!response.ok) throw new Error(`Export error: ${response.status}`);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `report.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  },

  // Opportunities
  listOpportunities: (params?: Record<string, string>): Promise<PaginatedResponse<Opportunity>> => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return requestList<Opportunity>(`/opportunities/${query}`);
  },
  getOpportunity: (id: string) => request<Opportunity>(`/opportunities/${id}`),
  createOpportunity: (data: OpportunityCreate) =>
    request<Opportunity>("/opportunities/", { method: "POST", body: JSON.stringify(data) }),
  updateOpportunity: (id: string, data: OpportunityUpdate) =>
    request<Opportunity>(`/opportunities/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteOpportunity: (id: string) =>
    request<void>(`/opportunities/${id}`, { method: "DELETE" }),
  bulkUpdateOpportunities: (data: BulkUpdateRequest) =>
    request<Opportunity[]>("/opportunities/bulk-update", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // SSE
  researchEvents: (jobId: string) =>
    new EventSource(`${API_URL}/events/research/${jobId}`),
};
