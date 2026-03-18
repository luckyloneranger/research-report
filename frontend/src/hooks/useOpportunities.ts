import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";

export function useOpportunities(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["opportunities", params],
    queryFn: () => api.listOpportunities(params),
  });
}

export function useUpdateOpportunity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.updateOpportunity(id, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["opportunities"] }),
  });
}
