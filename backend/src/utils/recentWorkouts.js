/**
 * Q2 / NFR: last-20 activities must stay under 100 ms and must not pull
 * unrelated payload (GPS coordinates, HR samples, photo URLs).
 * Index supports { userId, date, _id } filter + sort; projection keeps only
 * timeline summary fields. Optional blocks appear only when present.
 */
const RECENT_WORKOUTS_HINT = { userId: 1, date: -1, _id: -1 };

const RECENT_WORKOUT_SUMMARY_PROJECT = {
    userId: 1,
    workoutType: 1,
    date: 1,
    duration: 1,
    city: 1,
    calories: 1,
    schemaVersion: 1,
    deviceType: 1,
    "deviceInfo.device": 1,
    "deviceInfo.model": 1,
    "gpsRoute.distance": 1,
    "gpsRoute.unit": 1,
    "heartRate.average": 1,
    "heartRate.maximum": 1,
    photoCount: {
        $cond: [
            { $isArray: "$photos" },
            { $size: "$photos" },
            {
                $cond: [
                    { $and: [{ $ne: [{ $type: "$photos" }, "missing"] }, { $ne: ["$photos", null] }] },
                    1,
                    0
                ]
            }
        ]
    }
};

/**
 * @param {import("mongoose").Model} WorkoutLog
 * @param {import("mongoose").Types.ObjectId} userObjectId
 * @param {number} [limit=20]
 */
async function findRecentWorkoutSummaries(WorkoutLog, userObjectId, limit = 20) {
    return WorkoutLog.aggregate([
        { $match: { userId: userObjectId } },
        { $sort: { date: -1, _id: -1 } },
        { $limit: limit },
        { $project: RECENT_WORKOUT_SUMMARY_PROJECT }
    ])
        .hint(RECENT_WORKOUTS_HINT)
        .exec();
}

module.exports = {
    RECENT_WORKOUTS_HINT,
    RECENT_WORKOUT_SUMMARY_PROJECT,
    findRecentWorkoutSummaries
};
