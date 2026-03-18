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
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: ["opportunities"] });
      const previousQueries = queryClient.getQueriesData<PaginatedResponse<Opportunity>>({
        queryKey: ["opportunities"],
      });
      queryClient.setQueriesData<PaginatedResponse<Opportunity>>(
        { queryKey: ["opportunities"] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((opp) =>
              opp.id === id ? { ...opp, ...data } as Opportunity : opp
            ),
          };
        }
      );
      return { previousQueries };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousQueries) {
        for (const [key, data] of context.previousQueries) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: () =>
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
