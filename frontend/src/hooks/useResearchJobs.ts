import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import type { ResearchJob } from "../types";
import type { PaginatedResponse } from "../api/client";

export function useResearchJobs(params?: Record<string, string>) {
  return useQuery<PaginatedResponse<ResearchJob>>({
    queryKey: ["research", params],
    queryFn: () => api.listResearch(params),
  });
}

export function useCreateResearch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.createResearch,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["research"] }),
  });
}

export function useRetryResearch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.retryResearch(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["research"] }),
  });
}
