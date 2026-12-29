import express from 'express';
import {
  FitnessProfile,
  FitnessGoal,
  NutritionTarget,
  FoodLog,
  WaterLog,
  WorkoutLog,
  ActivityLog,
  SleepLog,
  RecoveryLog,
  BodyMeasurement,
  Habit,
  HabitLog,
} from '../models/index.js';
import { asyncHandler } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { toDateKey, addDays, getDateRangeKeys } from '../utils/date.js';

const router = express.Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const today = toDateKey(req.query.date || new Date());
    const weekStart = addDays(today, -6);
    const weekKeys = getDateRangeKeys(weekStart, today);

    const [
      profile,
      goal,
      target,
      foodLogsToday,
      waterLogsToday,
      workoutsToday,
      activitiesToday,
      sleepToday,
      recoveryToday,
      habits,
      habitLogsToday,
      weekFood,
      weekWorkouts,
      weekActivities,
      weekSleep,
      recentMeasurements,
    ] = await Promise.all([
      FitnessProfile.findOne({ userId: req.userId }),
      FitnessGoal.findOne({ userId: req.userId }),
      NutritionTarget.findOne({ userId: req.userId }),
      FoodLog.find({ userId: req.userId, date: today }),
      WaterLog.find({ userId: req.userId, date: today }),
      WorkoutLog.find({ userId: req.userId, date: today }),
      ActivityLog.find({ userId: req.userId, date: today }),
      SleepLog.find({ userId: req.userId, date: today }).sort({ createdAt: -1 }),
      RecoveryLog.findOne({ userId: req.userId, date: today }),
      Habit.find({ userId: req.userId, archived: false }),
      HabitLog.find({ userId: req.userId, date: today, completed: true }),
      FoodLog.find({ userId: req.userId, date: { $gte: weekStart, $lte: today } }),
      WorkoutLog.find({ userId: req.userId, date: { $gte: weekStart, $lte: today } }),
      ActivityLog.find({ userId: req.userId, date: { $gte: weekStart, $lte: today } }),
      SleepLog.find({ userId: req.userId, date: { $gte: weekStart, $lte: today } }),
      BodyMeasurement.find({ userId: req.userId, weightKg: { $ne: null } }).sort({ date: -1 }).limit(30),
    ]);

    const nutritionConsumed = foodLogsToday.reduce(
      (acc, l) => {
        acc.calories += l.totals.calories || 0;
        acc.protein += l.totals.protein || 0;
        acc.carbs += l.totals.carbs || 0;
        acc.fat += l.totals.fat || 0;
        acc.fibre += l.totals.fibre || 0;
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 }
    );
    const waterMl = waterLogsToday.reduce((sum, l) => sum + (l.amountMl || 0), 0);

    const activityToday = activitiesToday.reduce(
      (acc, l) => {
        acc.steps += l.steps || 0;
        acc.walkingDistanceKm += l.distanceKm || 0;
        acc.activeMinutes += l.durationMin || 0;
        acc.cardioMinutes += l.isCardio ? l.durationMin || 0 : 0;
        acc.estimatedCaloriesBurned += l.estimatedCaloriesBurned || 0;
        return acc;
      },
      { steps: 0, walkingDistanceKm: 0, activeMinutes: 0, cardioMinutes: 0, estimatedCaloriesBurned: 0 }
    );
    const workoutMinutesToday = workoutsToday.reduce((sum, w) => sum + (w.durationMin || 0), 0);

    // Weekly trend series (only real user data, nulls/zeros faithfully representing unlogged days)
    const weeklySeries = weekKeys.map((d) => {
      const f = weekFood.filter((x) => x.date === d);
      const w = weekWorkouts.filter((x) => x.date === d);
      const a = weekActivities.filter((x) => x.date === d);
      const sl = weekSleep.filter((x) => x.date === d);

      return {
        date: d,
        label: new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
        calories: Math.round(f.reduce((s, x) => s + (x.totals.calories || 0), 0)),
        protein: Math.round(f.reduce((s, x) => s + (x.totals.protein || 0), 0)),
        workoutMinutes: w.reduce((s, x) => s + (x.durationMin || 0), 0),
        workoutLogged: w.length > 0 ? 1 : 0,
        steps: a.reduce((s, x) => s + (x.steps || 0), 0),
        sleepHours: sl.length ? Math.round(sl.reduce((s, x) => s + x.durationHours, 0) * 10) / 10 : null,
      };
    });

    const weightTrend = [...recentMeasurements]
      .reverse()
      .map((m) => ({ date: m.date, weightKg: m.weightKg }));

    const dailyCalorieTarget = target?.dailyCalories || profile?.estimatedTdee || 0;
    const caloriesConsumed = Math.round(nutritionConsumed.calories);

    res.json({
      date: today,
      isDemo: req.user.isDemo,
      user: {
        fullName: req.user.fullName,
        stepGoal: req.user.preferences?.dailyStepGoal || 8000,
      },
      profile,
      goal,
      target: target || null,
      daily: {
        caloriesTarget: dailyCalorieTarget,
        caloriesConsumed,
        caloriesRemaining: dailyCalorieTarget ? dailyCalorieTarget - caloriesConsumed : 0,
        protein: Math.round(nutritionConsumed.protein * 10) / 10,
        carbs: Math.round(nutritionConsumed.carbs * 10) / 10,
        fat: Math.round(nutritionConsumed.fat * 10) / 10,
        fibre: Math.round(nutritionConsumed.fibre * 10) / 10,
        waterMl,
        steps: activityToday.steps,
        walkingDistanceKm: Math.round(activityToday.walkingDistanceKm * 100) / 100,
        activeMinutes: activityToday.activeMinutes,
        cardioMinutes: activityToday.cardioMinutes,
        estimatedCaloriesBurned: Math.round(activityToday.estimatedCaloriesBurned),
        workoutStatus: workoutsToday.length > 0 ? 'completed' : 'not_logged',
        workoutCount: workoutsToday.length,
        workoutDurationMin: workoutMinutesToday,
        sleepDurationHours: sleepToday.length
          ? Math.round(sleepToday.reduce((s, x) => s + x.durationHours, 0) * 10) / 10
          : null,
        sleepQuality: sleepToday[0]?.quality || null,
        recovery: recoveryToday || null,
        habitsCompleted: habitLogsToday.length,
        habitsTotal: habits.length,
      },
      weekly: {
        series: weeklySeries,
        weightTrend,
        workoutsCompleted: weekWorkouts.length,
      },
    });
  })
);

export default router;
