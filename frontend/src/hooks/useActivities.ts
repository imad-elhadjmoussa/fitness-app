import { useQuery } from "@tanstack/react-query"
import { getActivities, getRecentActivitiesWithMeta } from "@/api"

export function useActivities(userId: string, limit = 20) {
  return useQuery({
    queryKey: ["activities", userId, limit],
    queryFn: () => getActivities(userId, limit),
    enabled: Boolean(userId),
  })
}

/** Timeline Q2 probe: activities + under-100ms meta. */
export function useTimelineActivities(userId: string) {
  return useQuery({
    queryKey: ["activities", userId, 20, "meta"],
    queryFn: () => getRecentActivitiesWithMeta(userId),
    enabled: Boolean(userId),
  })
}
