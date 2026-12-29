import express from 'express';
import {
  FoodLog,
  WorkoutLog,
  ActivityLog,
  SleepLog,
  RecoveryLog,
  BodyMeasurement,
  HabitLog,
  NutritionTarget,
} from '../models/index.js';
import { asyncHandler } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { toDateKey, addDays, getDateRangeKeys } from '../utils/date.js';

const router = express.Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const end = toDateKey(req.query.to || new Date());
    const rangeParam = req.query.range || '7d';
    let daysBack = 6;
    if (rangeParam === '1d' || rangeParam === 'daily') daysBack = 0;
    else if (rangeParam === '30d' || rangeParam === 'monthly') daysBack = 29;
    else if (rangeParam === '90d') daysBack = 89;

    const start = req.query.from ? toDateKey(req.query.from) : addDays(end, -daysBack);
    const keys = getDateRangeKeys(start, end);

    const [foodLogs, workoutLogs, activityLogs, sleepLogs, recoveryLogs, measurements, habitLogs, target] =
      await Promise.all([
        FoodLog.find({ userId: req.userId, date: { $gte: start, $lte: end } }),
        WorkoutLog.find({ userId: req.userId, date: { $gte: start, $lte: end } }),
        ActivityLog.find({ userId: req.userId, date: { $gte: start, $lte: end } }),
        SleepLog.find({ userId: req.userId, date: { $gte: start, $lte: end } }),
        RecoveryLog.find({ userId: req.userId, date: { $gte: start, $lte: end } }),
        BodyMeasurement.find({ userId: req.userId, date: { $gte: start, $lte: end }, weightKg: { $ne: null } }).sort({ date: 1 }),
        HabitLog.find({ userId: req.userId, date: { $gte: start, $lte: end }, completed: true }),
        NutritionTarget.findOne({ userId: req.userId }),
      ]);

    const daily = keys.map((date) => {
      const f = foodLogs.filter((x) => x.date === date);
      const w = workoutLogs.filter((x) => x.date === date);
      const a = activityLogs.filter((x) => x.date === date);
      const s = sleepLogs.filter((x) => x.date === date);
      const r = recoveryLogs.find((x) => x.date === date);
      const h = habitLogs.filter((x) => x.date === date);
      const m = measurements.find((x) => x.date === date);

      return {
        date,
        label: date.slice(5),
        calories: Math.round(f.reduce((sum, x) => sum + (x.totals.calories || 0), 0)),
        protein: Math.round(f.reduce((sum, x) => sum + (x.totals.protein || 0), 0)),
        carbs: Math.round(f.reduce((sum, x) => sum + (x.totals.carbs || 0), 0)),
        fat: Math.round(f.reduce((sum, x) => sum + (x.totals.fat || 0), 0)),
        fibre: Math.round(f.reduce((sum, x) => sum + (x.totals.fibre || 0), 0)),
        workouts: w.length,
        workoutMinutes: w.reduce((sum, x) => sum + (x.durationMin || 0), 0),
        volumeKg: w.reduce((sum, x) => sum + (x.totalVolumeKg || 0), 0),
        steps: a.reduce((sum, x) => sum + (x.steps || 0), 0),
        activeMinutes: a.reduce((sum, x) => sum + (x.durationMin || 0), 0),
        sleepHours: s.length ? Math.round(s.reduce((sum, x) => sum + x.durationHours, 0) * 10) / 10 : null,
        sleepQuality: s.length ? s[0].quality : null,
        energy: r?.energyLevel ?? null,
        soreness: r?.muscleSoreness ?? null,
        fatigue: r?.fatigue ?? null,
        stress: r?.stress ?? null,
        weightKg: m?.weightKg ?? null,
        habitsCompleted: h.length,
      };
    });

    const foodDays = daily.filter((d) => d.calories > 0);
    const sleepDays = daily.filter((d) => d.sleepHours != null);
    const recoveryDays = daily.filter((d) => d.energy != null);

    res.json({
      range: { start, end, days: keys.length },
      target,
      daily,
      summary: {
        avgCalories: foodDays.length ? Math.round(foodDays.reduce((s, d) => s + d.calories, 0) / foodDays.length) : 0,
        avgProtein: foodDays.length ? Math.round(foodDays.reduce((s, d) => s + d.protein, 0) / foodDays.length) : 0,
        totalWorkouts: workoutLogs.length,
        totalWorkoutMinutes: workoutLogs.reduce((s, w) => s + (w.durationMin || 0), 0),
        totalSteps: activityLogs.reduce((s, a) => s + (a.steps || 0), 0),
        avgSleepHours: sleepDays.length
          ? Math.round((sleepDays.reduce((s, d) => s + d.sleepHours, 0) / sleepDays.length) * 10) / 10
          : 0,
        avgEnergy: recoveryDays.length
          ? Math.round((recoveryDays.reduce((s, d) => s + d.energy, 0) / recoveryDays.length) * 10) / 10
          : 0,
        weightStart: measurements[0]?.weightKg ?? null,
        weightEnd: measurements[measurements.length - 1]?.weightKg ?? null,
        habitCompletions: habitLogs.length,
      },
    });
  })
);

export default router;
