import { useQuery } from "@tanstack/react-query";
import { api, API_BASE } from "../../api/client.js";
import { readJSON, writeJSON } from "../../lib/storage.js";

const CACHE_KEY = `ss_features:${API_BASE}`;
export function useFeatures() {
  const query = useQuery({
    queryKey: ["features"],
    queryFn: async () => {
      try {
        const data = (await api.get("/features")).data.data;
        writeJSON(CACHE_KEY, data);
        return data;
      } catch (error) {
        if (error.response?.status === 404) writeJSON(CACHE_KEY, null);
        throw error;
      }
    },
    staleTime: 300_000,
    retry: false,
  });
  // Only the local cyber tool may remain enabled offline. Staff modules require live API access.
  const offline = query.fetchStatus === "paused" || (query.isError && !query.error?.response);
  return {
    ...(query.data ?? (offline ? { cyberCentre: readJSON(CACHE_KEY)?.cyberCentre === true } : {})),
    loading: query.isPending && !offline,
  };
}
