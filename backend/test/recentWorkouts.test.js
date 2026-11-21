const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
    RECENT_WORKOUTS_HINT,
    RECENT_WORKOUT_SUMMARY_PROJECT,
    findRecentWorkoutSummaries
} = require("../src/utils/recentWorkouts");

test("recent-workouts hint matches the Q2 compound index", () => {
    assert.deepEqual(RECENT_WORKOUTS_HINT, {
        userId: 1,
        date: -1,
        _id: -1
    });
});

test("summary projection omits heavy GPS, HR samples, and photo payloads", () => {
    const keys = Object.keys(RECENT_WORKOUT_SUMMARY_PROJECT);
    assert.ok(keys.includes("photoCount"));
    assert.ok(!keys.includes("photos"));
    assert.equal(RECENT_WORKOUT_SUMMARY_PROJECT["gpsRoute.distance"], 1);
    assert.equal(RECENT_WORKOUT_SUMMARY_PROJECT["gpsRoute.coordinates"], undefined);
    assert.equal(RECENT_WORKOUT_SUMMARY_PROJECT["heartRate.measurements"], undefined);
    assert.equal(RECENT_WORKOUT_SUMMARY_PROJECT["heartRate.average"], 1);
});

test("findRecentWorkoutSummaries builds match/sort/limit/project with hint", async () => {
    const stages = [];
    let hinted;
    const fakeModel = {
        aggregate(pipeline) {
            stages.push(...pipeline);
            return {
                hint(index) {
                    hinted = index;
                    return {
                        exec: async () => [{ workoutType: "run", photoCount: 0 }]
                    };
                }
            };
        }
    };

    const userId = { toString: () => "507f1f77bcf86cd799439011" };
    const rows = await findRecentWorkoutSummaries(fakeModel, userId, 20);

    assert.equal(stages[0].$match.userId, userId);
    assert.deepEqual(stages[1].$sort, { date: -1, _id: -1 });
    assert.equal(stages[2].$limit, 20);
    assert.equal(stages[3].$project, RECENT_WORKOUT_SUMMARY_PROJECT);
    assert.deepEqual(hinted, RECENT_WORKOUTS_HINT);
    assert.equal(rows.length, 1);
});
