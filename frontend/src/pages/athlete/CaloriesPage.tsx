import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Plus,
  TrendingUp,
  Trophy,
} from "lucide-react"
import { useRole } from "@/context/RoleContext"
import { useAuth } from "@/context/AuthContext"
import { useCalories } from "@/hooks/useCalories"
import { useActivities } from "@/hooks/useActivities"
import { CaloriesChart, fillDailySeries } from "@/components/CaloriesChart"
import { ActivityCard } from "@/components/ActivityCard"
import { ClientSelector } from "@/components/ClientSelector"
import { DataState } from "@/components/DataState"
import { KpiCard } from "@/components/KpiCard"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

function monthRangeFromOffset(offset: number): {
  from: string
  to: string
  label: string
  isCurrent: boolean
} {
  const now = new Date()
  const anchor = new Date(now.getFullYear(), now.getMonth() + offset, 1)
  const fromDate = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  const toDate = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0)
  const fmt = (d: Date) => {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${y}-${m}-${day}`
  }
  const label = fromDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  })
  return {
    from: fmt(fromDate),
    to: fmt(toDate),
    label,
    isCurrent: offset === 0,
  }
}

export function CaloriesPage() {
  const navigate = useNavigate()
  const { role, currentUserId } = useRole()
  const { user } = useAuth()
  const userId = role === "athlete" ? user?._id || "" : currentUserId
  const [monthOffset, setMonthOffset] = useState(0)
  const range = useMemo(() => monthRangeFromOffset(monthOffset), [monthOffset])

  const { data, isLoading, isError, error, refetch } = useCalories(
    userId,
    range.from,
    range.to
  )
  const { data: activities } = useActivities(userId, 50)

  const monthSeries = useMemo(
    () => fillDailySeries(data ?? [], range.from, range.to, userId),
    [data, range.from, range.to, userId]
  )

  const kpis = useMemo(() => {
    const activeDays = monthSeries.filter((r) => r.totalCalories > 0)
    const total = monthSeries.reduce((sum, r) => sum + r.totalCalories, 0)
    const avg = activeDays.length
      ? Math.round(total / activeDays.length)
      : 0
    const best = monthSeries.reduce(
      (acc, r) => (r.totalCalories > acc.totalCalories ? r : acc),
      monthSeries[0] ?? { day: "—", totalCalories: 0, userId }
    )
    return {
      total,
      avg,
      best,
      activeDays: activeDays.length,
      daysInMonth: monthSeries.length,
    }
  }, [monthSeries, userId])

  const topSessions = useMemo(() => {
    const list = activities ?? []
    return list
      .filter((a) => {
        const day = a.startedAt?.slice(0, 10)
        if (!day) return false
        return day >= range.from && day <= range.to && (a.calories ?? 0) > 0
      })
      .sort((a, b) => (b.calories ?? 0) - (a.calories ?? 0))
      .slice(0, 3)
  }, [activities, range.from, range.to])

  const hasAnyBurn = kpis.total > 0
  const isAthlete = role === "athlete"

  return (
    <div className="page-stack page-stack-calories">
      <section className="page-hero" aria-label="Calorie burn overview">
        <img
          src="/images/calories/hero.jpg"
          alt=""
          className="page-hero-media"
          decoding="async"
        />
        <div className="page-hero-scrim" aria-hidden />
        <div className="page-hero-content">
          <div>
            <p className="page-hero-brand">FitPulse</p>
            <p className="page-hero-kicker">Calorie burn</p>
          </div>
          <div>
            <p className="page-hero-total">
              {isLoading ? "—" : kpis.total.toLocaleString()}
              <span className="ml-2 text-2xl font-medium text-white/70 sm:text-3xl">
                kcal
              </span>
            </p>
            <p className="page-hero-support">
              Total burn for {range.label}
              {role === "coach" ? " · selected client" : ""}.
              {hasAnyBurn
                ? ` ${kpis.activeDays} active day${kpis.activeDays === 1 ? "" : "s"} so far.`
                : " Log sessions with calories to build this month's story."}
            </p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={() => setMonthOffset((o) => o - 1)}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <p className="min-w-[10rem] text-center text-sm font-medium tabular-nums">
            {range.label}
          </p>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next month"
            disabled={range.isCurrent}
            onClick={() => setMonthOffset((o) => Math.min(0, o + 1))}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
        {role === "coach" ? <ClientSelector /> : null}
      </div>

      <DataState
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        isEmpty={false}
        loadingFallback={
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
            </div>
            <Skeleton className="h-72 w-full" />
          </div>
        }
      >
        <div className="kpi-stagger grid gap-3 sm:grid-cols-3">
          <KpiCard
            title="Month total"
            value={`${kpis.total.toLocaleString()} kcal`}
            hint={`${kpis.activeDays} active day${kpis.activeDays === 1 ? "" : "s"}`}
            icon={<Flame className="size-4" />}
            accent="primary"
          />
          <KpiCard
            title="Avg / active day"
            value={`${kpis.avg.toLocaleString()} kcal`}
            hint={`across ${kpis.daysInMonth} days`}
            icon={<TrendingUp className="size-4" />}
            accent="warm"
          />
          <KpiCard
            title="Best day"
            value={
              hasAnyBurn
                ? `${kpis.best.totalCalories.toLocaleString()} kcal`
                : "—"
            }
            hint={hasAnyBurn ? kpis.best.day : "No sessions yet"}
            icon={<Trophy className="size-4" />}
            accent="gold"
          />
        </div>

        <Card className="surface-card">
          <CardHeader>
            <CardTitle>Daily burn</CardTitle>
            <CardDescription>
              Full {range.label} calendar · dashed line marks average on active
              days
            </CardDescription>
          </CardHeader>
          <CardContent>
            {hasAnyBurn ? (
              <CaloriesChart
                data={data ?? []}
                from={range.from}
                to={range.to}
              />
            ) : (
              <div className="empty-burn-panel">
                <Flame className="size-8 text-primary/70" />
                <div>
                  <p className="font-display text-lg font-semibold tracking-tight">
                    No calories logged this month
                  </p>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    Add a workout with calories to see daily burn bars and
                    month totals light up here.
                  </p>
                </div>
                {isAthlete ? (
                  <Button onClick={() => navigate("/workouts/new")}>
                    <Plus data-icon="inline-start" />
                    Log your first burn
                  </Button>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>

        {topSessions.length > 0 ? (
          <section className="space-y-3">
            <div>
              <h2 className="font-display text-xl font-semibold tracking-tight">
                Highest burns
              </h2>
              <p className="text-sm text-muted-foreground">
                Top sessions in {range.label}
              </p>
            </div>
            <div className="grid gap-3">
              {topSessions.map((activity) => (
                <ActivityCard key={activity._id} activity={activity} />
              ))}
            </div>
          </section>
        ) : null}
      </DataState>
    </div>
  )
}
