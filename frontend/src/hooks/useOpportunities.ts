import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import type { Opportunity, OpportunityCreate, OpportunityUpdate, BulkUpdateRequest } from "../types";
import type { PaginatedResponse } from "../api/client";

export function useOpportunities(params?: Record<string, string>) {
  return useQuery<PaginatedResponse<Opportunity>>({
    queryKey: ["opportunities", params],
    queryFn: () => api.listOpportunities(params),
  });
}

export function useUpdateOpportunity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: OpportunityUpdate }) =>
      api.updateOpportunity(id, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["opportunities"] }),
  });
}

export function useCreateOpportunity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: OpportunityCreate) => api.createOpportunity(data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["opportunities"] }),
  });
}

export function useDeleteOpportunity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteOpportunity(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["opportunities"] }),
  });
}

export function useBulkUpdateOpportunities() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BulkUpdateRequest) => api.bulkUpdateOpportunities(data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["opportunities"] }),
  });
}
