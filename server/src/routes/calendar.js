import express from 'express';
import {
  FoodLog,
  WorkoutLog,
  ActivityLog,
  SleepLog,
  RecoveryLog,
  HabitLog,
  WaterLog,
  BodyMeasurement,
} from '../models/index.js';
import { asyncHandler } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { getMonthBounds, toDateKey } from '../utils/date.js';

const router = express.Router();
router.use(requireAuth);

router.get(
  '/month',
  asyncHandler(async (req, res) => {
    const now = new Date();
    const year = Number(req.query.year) || now.getUTCFullYear();
    const month = Number(req.query.month) || now.getUTCMonth() + 1;
    const { start, end } = getMonthBounds(year, month);

    const [food, workouts, activities, sleep, recovery, habits] = await Promise.all([
      FoodLog.find({ userId: req.userId, date: { $gte: start, $lte: end } }).select('date totals.calories'),
      WorkoutLog.find({ userId: req.userId, date: { $gte: start, $lte: end } }).select('date title durationMin'),
      ActivityLog.find({ userId: req.userId, date: { $gte: start, $lte: end } }).select('date steps durationMin'),
      SleepLog.find({ userId: req.userId, date: { $gte: start, $lte: end } }).select('date durationHours'),
      RecoveryLog.find({ userId: req.userId, date: { $gte: start, $lte: end } }).select('date overallFeeling isRestDay'),
      HabitLog.find({ userId: req.userId, date: { $gte: start, $lte: end }, completed: true }).select('date'),
    ]);

    const days = {};
    const ensure = (d) => {
      if (!days[d]) {
        days[d] = {
          date: d,
          foodCount: 0,
          calories: 0,
          workoutCount: 0,
          activityCount: 0,
          steps: 0,
          sleepLogged: false,
          sleepHours: 0,
          recoveryLogged: false,
          isRestDay: false,
          habitsCompleted: 0,
        };
      }
      return days[d];
    };

    for (const x of food) {
      const e = ensure(x.date);
      e.foodCount += 1;
      e.calories += x.totals?.calories || 0;
    }
    for (const x of workouts) ensure(x.date).workoutCount += 1;
    for (const x of activities) {
      const e = ensure(x.date);
      e.activityCount += 1;
      e.steps += x.steps || 0;
    }
    for (const x of sleep) {
      const e = ensure(x.date);
      e.sleepLogged = true;
      e.sleepHours = Math.round((e.sleepHours + x.durationHours) * 10) / 10;
    }
    for (const x of recovery) {
      const e = ensure(x.date);
      e.recoveryLogged = true;
      e.isRestDay = x.isRestDay;
    }
    for (const x of habits) ensure(x.date).habitsCompleted += 1;

    res.json({ year, month, start, end, days });
  })
);

router.get(
  '/day',
  asyncHandler(async (req, res) => {
    const date = toDateKey(req.query.date || new Date());
    const [foodLogs, waterLogs, workoutLogs, activityLogs, sleepLogs, recoveryLog, habitLogs, measurements] =
      await Promise.all([
        FoodLog.find({ userId: req.userId, date }).sort({ createdAt: 1 }),
        WaterLog.find({ userId: req.userId, date }),
        WorkoutLog.find({ userId: req.userId, date }),
        ActivityLog.find({ userId: req.userId, date }),
        SleepLog.find({ userId: req.userId, date }),
        RecoveryLog.findOne({ userId: req.userId, date }),
        HabitLog.find({ userId: req.userId, date, completed: true }).populate('habitId', 'title category'),
        BodyMeasurement.find({ userId: req.userId, date }),
      ]);

    res.json({
      date,
      foodLogs,
      waterTotalMl: waterLogs.reduce((s, w) => s + w.amountMl, 0),
      workoutLogs,
      activityLogs,
      sleepLogs,
      recoveryLog,
      habitLogs,
      measurements,
    });
  })
);

export default router;
