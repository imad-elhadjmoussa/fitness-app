import type { ReactNode } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "cn"

interface KpiCardProps {
  title: string
  value: ReactNode
  hint?: string
  icon?: ReactNode
  accent?: "default" | "primary" | "warm" | "gold"
}

const accentStyles: Record<NonNullable<KpiCardProps["accent"]>, string> = {
  default: "bg-muted text-muted-foreground",
  primary: "bg-primary/12 text-primary",
  warm: "bg-[color-mix(in_oklch,var(--chart-2)_18%,transparent)] text-[var(--chart-2)]",
  gold: "bg-[color-mix(in_oklch,var(--chart-4)_20%,transparent)] text-[var(--chart-4)]",
}

export function KpiCard({
  title,
  value,
  hint,
  icon,
  accent = "default",
}: KpiCardProps) {
  return (
    <Card size="sm" className="surface-card">
      <CardHeader className="pb-0">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            {title}
          </CardTitle>
          {icon ? (
            <span
              className={cn(
                "inline-flex size-8 shrink-0 items-center justify-center rounded-lg",
                accentStyles[accent]
              )}
            >
              {icon}
            </span>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {value}
        </p>
        {hint ? (
          <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
        ) : null}
      </CardContent>
    </Card>
  )
}
