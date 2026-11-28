import { apiData, apiEnvelope } from "./client"
import { workoutToActivity } from "@/lib/mappers"
import { computeStreaks } from "@/lib/streaks"
import type {
  Activity,
  AuthPayload,
  ClusterStatus,
  CreateWorkoutInput,
  DailyStat,
  EngagementStat,
  MultiCityRow,
  RecentWorkoutsMeta,
  RegisterInput,
  StreakRow,
  User,
  Workout,
} from "@/types"
import { getStoredUserJson } from "@/lib/auth-storage"
import {
  isStaticRole,
} from "@/lib/static-access"

function getSessionRole() {
  try {
    const raw = getStoredUserJson()
    if (!raw) return undefined
    const user = JSON.parse(raw) as User
    return user.role
  } catch {
    return undefined
  }
}

export async function login(
  email: string,
  password: string
): Promise<AuthPayload> {
  return apiData<AuthPayload>("/api/auth/login", {
    method: "POST",
    auth: false,
    body: JSON.stringify({ email, password }),
  })
}

export async function register(input: RegisterInput): Promise<AuthPayload> {
  return apiData<AuthPayload>("/api/users", {
    method: "POST",
    auth: false,
    body: JSON.stringify(input),
  })
}

export async function getMe(): Promise<User> {
  return apiData<User>("/api/auth/me")
}

export async function getUsers(role?: string): Promise<User[]> {
  if (isStaticRole(getSessionRole())) {
    return apiData<User[]>("/api/users/public/athletes", { auth: false })
  }
  const q = role ? `?role=${encodeURIComponent(role)}` : ""
  return apiData<User[]>(`/api/users${q}`)
}

export async function getUser(userId: string): Promise<User> {
  if (isStaticRole(getSessionRole())) {
    return apiData<User>(
      `/api/users/public/athletes/${encodeURIComponent(userId)}`,
      { auth: false }
    )
  }
  return apiData<User>(`/api/users/${encodeURIComponent(userId)}`)
}

export async function updateUserProfile(
  id: string,
  patch: {
    fitnessGoal?: string
    weight?: number
    contact?: { phone?: string; address?: string }
  }
): Promise<User> {
  return apiData<User>(`/api/users/${encodeURIComponent(id)}/profile`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  })
}

export async function updateUser(
  id: string,
  patch: {
    goal?: string
    weightKg?: number
    contact?: { email?: string; phone?: string }
  }
): Promise<User> {
  return updateUserProfile(id, {
    ...(patch.goal ? { fitnessGoal: patch.goal } : {}),
    ...(patch.weightKg !== undefined ? { weight: patch.weightKg } : {}),
    ...(patch.contact?.phone
      ? { contact: { phone: patch.contact.phone } }
      : {}),
  })
}

async function fetchRecentWorkouts(userId: string): Promise<{
  workouts: Workout[]
  meta?: RecentWorkoutsMeta
}> {
  if (isStaticRole(getSessionRole())) {
    const { data, meta } = await apiEnvelope<Workout[]>(
      `/api/workouts/public/user/${encodeURIComponent(userId)}/recent`,
      { auth: false }
    )
    return { workouts: data, meta }
  }
  const { data, meta } = await apiEnvelope<Workout[]>(
    `/api/workouts/user/${encodeURIComponent(userId)}/recent`
  )
  return { workouts: data, meta }
}

export async function getActivities(
  userId: string,
  _limit = 20
): Promise<Activity[]> {
  const { workouts } = await fetchRecentWorkouts(userId)
  return workouts.map(workoutToActivity)
}

/** Timeline / Q2: last-20 summaries + server latency meta. */
export async function getRecentActivitiesWithMeta(userId: string): Promise<{
  activities: Activity[]
  meta?: RecentWorkoutsMeta
}> {
  const { workouts, meta } = await fetchRecentWorkouts(userId)
  return { activities: workouts.map(workoutToActivity), meta }
}

export async function createWorkout(
  input: CreateWorkoutInput
): Promise<Workout> {
  return apiData<Workout>("/api/workouts", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function getCalories(
  userId: string,
  from?: string,
  to?: string
): Promise<DailyStat[]> {
  const activities = await getActivities(userId, 50)
  const map = new Map<string, number>()

  for (const activity of activities) {
    const day = activity.startedAt.slice(0, 10)
    map.set(day, (map.get(day) ?? 0) + (activity.calories || 0))
  }

  let rows = [...map.entries()].map(([day, totalCalories]) => ({
    userId,
    day,
    totalCalories,
  }))
  if (from) rows = rows.filter((row) => row.day >= from)
  if (to) rows = rows.filter((row) => row.day <= to)

  return rows.sort((a, b) => a.day.localeCompare(b.day))
}

export async function getLeaderboard(): Promise<StreakRow[]> {
  const users = await getUsers("athlete")
  const rows = await Promise.all(
    users.map(async (user) => {
      // Public summary so athletes can rank peers (protected route is own-only).
      const workouts = await apiData<Workout[]>(
        `/api/workouts/public/user/${encodeURIComponent(user._id)}/recent`,
        { auth: false }
      )
      const { current, longest } = computeStreaks(
        workouts.map((w) =>
          typeof w.date === "string" ? w.date : new Date(w.date).toISOString()
        )
      )
      return {
        userId: user._id,
        name: `${user.firstName} ${user.lastName}`.trim(),
        current,
        longest,
      }
    })
  )

  return rows.sort(
    (a, b) => b.current - a.current || b.longest - a.longest || a.name.localeCompare(b.name)
  )
}

export async function getSchemaVariety(): Promise<Activity[]> {
  const users = await getUsers()
  const all: Activity[] = []

  for (const user of users.slice(0, 5)) {
    all.push(...await getActivities(user._id, 20))
  }

  return all.sort(
    (a, b) =>
      new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
  )
}

export async function getMultiCity(): Promise<MultiCityRow[]> {
  if (!isStaticRole(getSessionRole())) return []
  return apiData<MultiCityRow[]>("/api/workouts/public/multi-city", {
    auth: false,
  })
}

export async function getEngagement(): Promise<EngagementStat[]> {
  return []
}

export async function getClusterStatus(
  adminKey: string
): Promise<ClusterStatus> {
  return apiData<ClusterStatus>("/api/admin/cluster", {
    auth: false,
    headers: { "x-admin-key": adminKey },
  })
}
