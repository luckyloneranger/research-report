import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";

export function useResearchJobs() {
  return useQuery({ queryKey: ["research"], queryFn: api.listResearch });
}

export function useCreateResearch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.createResearch,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["research"] }),
  });
}
