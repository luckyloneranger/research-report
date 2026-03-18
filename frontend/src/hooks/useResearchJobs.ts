import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import type { ResearchJob } from "../types";

export function useResearchJobs() {
  return useQuery<ResearchJob[]>({ queryKey: ["research"], queryFn: api.listResearch });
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
