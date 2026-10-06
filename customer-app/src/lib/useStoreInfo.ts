import { useQuery } from "@tanstack/react-query";
import { getStoreInfo } from "../api/store";

export function useStoreInfo() {
  return useQuery({ queryKey: ["store-info"], queryFn: getStoreInfo, staleTime: 300_000 }).data ?? null;
}
