import { Badge } from "@/components/ui/badge"

type ClientStatus = "On track" | "Needs a nudge"

interface StatusBadgeProps {
  kind: "client"
  value: ClientStatus
}

export function StatusBadge({ value }: StatusBadgeProps) {
  const onTrack = value === "On track"
  return (
    <Badge variant={onTrack ? "default" : "secondary"}>{value}</Badge>
  )
}
