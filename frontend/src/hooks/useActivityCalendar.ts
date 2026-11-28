import { useQuery } from "@tanstack/react-query"
import { getActivities } from "@/api"

interface ActivityDay {
  date: string // YYYY-MM-DD
  count: number
}

export function useActivityCalendar(userId: string, days: number = 30) {
  return useQuery({
    queryKey: ["activityCalendar", userId, days],
    queryFn: async (): Promise<ActivityDay[]> => {
      const endDate = new Date()
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - days)

      const from = startDate.toISOString().split("T")[0]
      const to = endDate.toISOString().split("T")[0]

      // Fetch workouts in the date range
      const activities = await getActivities(userId, 100)

      // Group by date and count
      const countByDate = new Map<string, number>()

      activities.forEach((activity) => {
        const dateStr = activity.startedAt?.slice(0, 10)
        if (dateStr && dateStr >= from && dateStr <= to) {
          countByDate.set(dateStr, (countByDate.get(dateStr) || 0) + 1)
        }
      })

      // Convert to array
      const result: ActivityDay[] = Array.from(
        countByDate.entries()
      ).map(([date, count]) => ({ date, count }))

      return result
    },
    enabled: !!userId,
  })
}
