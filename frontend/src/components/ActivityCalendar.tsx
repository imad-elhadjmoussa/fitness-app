import { useMemo } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface ActivityCalendarProps {
  activities: Array<{
    date: string // YYYY-MM-DD
    count: number
  }>
  days?: number // defaults to 30
}

function getIntensityClass(count: number): string {
  if (count === 0) return "activity-cell-0"
  if (count === 1) return "activity-cell-1"
  if (count === 2) return "activity-cell-2"
  if (count <= 4) return "activity-cell-3"
  return "activity-cell-4"
}

export function ActivityCalendar({
  activities,
  days = 30,
}: ActivityCalendarProps) {
  const { dailyData, stats } = useMemo(() => {
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - days + 1)

    // Create a map of date -> count
    const activityMap = new Map(
      activities.map((a) => [a.date, a.count])
    )

    const dailyData: Array<{
      date: Date
      dateStr: string
      count: number
      dayLabel: string
    }> = []

    let totalActiveDays = 0
    let totalWorkouts = 0
    let currentStreak = 0
    let longestStreak = 0
    let tempStreak = 0

    // Build daily data
    const current = new Date(start)
    while (current <= end) {
      const dateStr = current.toISOString().split("T")[0]
      const count = activityMap.get(dateStr) || 0

      if (count > 0) {
        totalActiveDays++
        totalWorkouts += count
        tempStreak++
        longestStreak = Math.max(longestStreak, tempStreak)
      } else {
        tempStreak = 0
      }

      const dayLabel = current.toLocaleDateString("en-US", { weekday: "short" })

      dailyData.push({
        date: new Date(current),
        dateStr,
        count,
        dayLabel: dayLabel.slice(0, 1), // Just first letter
      })

      current.setDate(current.getDate() + 1)
    }

    // Current streak: today, or yesterday if today still empty
    currentStreak = 0
    let i = dailyData.length - 1
    if (i >= 0 && dailyData[i].count === 0) i--
    for (; i >= 0; i--) {
      if (dailyData[i].count > 0) currentStreak++
      else break
    }

    return {
      dailyData,
      stats: { totalActiveDays, totalWorkouts, currentStreak, longestStreak },
    }
  }, [activities, days])

  return (
    <Card className="surface-card">
      <CardHeader>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>Activity overview</CardTitle>
            <CardDescription>
              {stats.totalActiveDays} active days · {stats.totalWorkouts} workouts · past {days} days
            </CardDescription>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground">Less</span>
              <div className="flex gap-1">
                <div className="activity-cell activity-cell-0" />
                <div className="activity-cell activity-cell-1" />
                <div className="activity-cell activity-cell-2" />
                <div className="activity-cell activity-cell-3" />
                <div className="activity-cell activity-cell-4" />
              </div>
              <span className="text-muted-foreground">More</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex justify-center overflow-visible py-6">
          <div className="inline-flex flex-col gap-3" style={{ minWidth: "fit-content" }}>
            {/* Calendar grid */}
            <div className="flex justify-center gap-2">
              {dailyData.map((day, index) => {
                const isToday = day.date.toDateString() === new Date().toDateString()
                const isWeekStart = day.date.getDay() === 0

                return (
                  <div key={index} className="flex flex-col items-center gap-1.5">
                    {/* Day label - show only on Sundays or first/last day */}
                    <div className="h-3 text-[9px] font-medium text-muted-foreground">
                      {index === 0 || index === dailyData.length - 1 || isWeekStart
                        ? day.dayLabel
                        : ""}
                    </div>

                    {/* Activity cell with tooltip */}
                    <div className="relative group">
                      <div
                        className={`activity-cell-large ${getIntensityClass(day.count)} ${
                          isToday ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""
                        }`}
                        role="gridcell"
                        aria-label={`${day.count} workout${day.count === 1 ? "" : "s"} on ${day.date.toLocaleDateString()}`}
                      />

                      {/* Tooltip with higher z-index */}
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-[9999] mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-xl group-hover:block">
                        <p className="font-semibold text-popover-foreground">
                          {day.count} workout{day.count === 1 ? "" : "s"}
                        </p>
                        <p className="text-muted-foreground">
                          {day.date.toLocaleDateString("en-US", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                          })}
                        </p>
                      </div>
                    </div>

                    {/* Date label - show every 5 days */}
                    <div className="h-3 text-[9px] font-medium text-muted-foreground tabular-nums">
                      {index % 5 === 0 || index === dailyData.length - 1
                        ? day.date.getDate()
                        : ""}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Stats summary */}
            <div className="mt-1 flex flex-wrap justify-center items-center gap-x-6 gap-y-2 border-t border-border pt-3 text-sm">
              <div className="flex items-center gap-1.5">
                <div className="size-2 rounded-full bg-primary" />
                <span className="font-semibold tabular-nums">{stats.currentStreak}</span>
                <span className="text-muted-foreground">day current streak</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="size-2 rounded-full bg-primary/60" />
                <span className="font-semibold tabular-nums">{stats.longestStreak}</span>
                <span className="text-muted-foreground">longest streak</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
