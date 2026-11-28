/** Unique YYYY-MM-DD keys from ISO timestamps. */
export function activityDays(isoDates: string[]): string[] {
  return [
    ...new Set(
      isoDates
        .map((d) => d.slice(0, 10))
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    ),
  ].sort()
}

function dayUtc(isoDay: string): Date {
  return new Date(`${isoDay}T12:00:00.000Z`)
}

function addDays(isoDay: string, delta: number): string {
  const d = dayUtc(isoDay)
  d.setUTCDate(d.getUTCDate() + delta)
  return d.toISOString().slice(0, 10)
}

export function computeStreaks(isoDates: string[]): {
  current: number
  longest: number
} {
  const days = activityDays(isoDates)
  if (!days.length) return { current: 0, longest: 0 }

  let longest = 1
  let run = 1
  for (let i = 1; i < days.length; i++) {
    const gap =
      (dayUtc(days[i]).getTime() - dayUtc(days[i - 1]).getTime()) / 86_400_000
    if (gap === 1) {
      run++
      longest = Math.max(longest, run)
    } else {
      run = 1
    }
  }

  const set = new Set(days)
  const today = new Date().toISOString().slice(0, 10)
  let cursor = set.has(today) ? today : addDays(today, -1)
  let current = 0
  while (set.has(cursor)) {
    current++
    cursor = addDays(cursor, -1)
  }

  return { current, longest }
}
