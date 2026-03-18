import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import type { Report, ReportUpdate } from "../types";
import type { PaginatedResponse } from "../api/client";

export function useReports(params?: Record<string, string>) {
  return useQuery<PaginatedResponse<Report>>({
    queryKey: ["reports", params],
    queryFn: () => api.listReports(params),
  });
}

export function useReport(id: string) {
  return useQuery<Report>({
    queryKey: ["reports", id],
    queryFn: () => api.getReport(id),
    enabled: !!id,
  });
}

export function useUpdateReport(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ReportUpdate) => api.updateReport(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reports", id] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}

export function useDeleteReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteReport(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["reports"] }),
  });
}
