import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { DashboardStats, RecentUniversity } from "@/types";

export function useDashboardStats() {
  return useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: () => apiGet<DashboardStats>("/dashboard/stats"),
  });
}

export function useRecentUniversities() {
  return useQuery({
    queryKey: ["dashboard", "recent-universities"],
    queryFn: () => apiGet<RecentUniversity[]>("/dashboard/recent-universities"),
  });
}
