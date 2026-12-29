import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client.js";
export function useFeatures() {
  return (
    useQuery({
      queryKey: ["features"],
      queryFn: () => api.get("/features").then((r) => r.data.data),
      staleTime: 300_000,
      retry: false,
    }).data ?? {}
  );
}
