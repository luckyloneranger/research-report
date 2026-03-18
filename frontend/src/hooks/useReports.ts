import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";

export function useReports(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["reports", params],
    queryFn: () => api.listReports(params),
  });
}

export function useReport(id: string) {
  return useQuery({
    queryKey: ["reports", id],
    queryFn: () => api.getReport(id),
    enabled: !!id,
  });
}

export function useUpdateReport(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => api.updateReport(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reports", id] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}
