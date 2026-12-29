import express from 'express';
import { z } from 'zod';
import { Habit, HabitLog } from '../models/index.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { toDateKey, addDays } from '../utils/date.js';

const router = express.Router();
router.use(requireAuth);

function calculateStreak(completedDatesSet, referenceDate) {
  let streak = 0;
  let cursor = referenceDate;
  if (!completedDatesSet.has(cursor)) {
    cursor = addDays(cursor, -1);
  }
  while (completedDatesSet.has(cursor) && streak < 365) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const date = toDateKey(req.query.date || new Date());
    const from = addDays(date, -60);

    const [habits, logs] = await Promise.all([
      Habit.find({ userId: req.userId, archived: false }).sort({ createdAt: 1 }),
      HabitLog.find({ userId: req.userId, date: { $gte: from, $lte: date }, completed: true }),
    ]);

    const byHabit = new Map();
    for (const log of logs) {
      const k = String(log.habitId);
      if (!byHabit.has(k)) byHabit.set(k, new Set());
      byHabit.get(k).add(log.date);
    }

    const items = habits.map((h) => {
      const set = byHabit.get(String(h._id)) || new Set();
      return {
        ...h.toObject(),
        completedToday: set.has(date),
        streak: calculateStreak(set, date),
        recentDates: Array.from(set).filter((d) => d >= addDays(date, -13)).sort(),
      };
    });

    res.json({ date, habits: items });
  })
);

router.post(
  '/',
  validateBody(
    z.object({
      title: z.string().trim().min(1).max(100),
      category: z.string().trim().max(40).default('Wellness'),
      targetDaysPerWeek: z.number().int().min(1).max(7).default(7),
      color: z.string().trim().max(20).default('#FFA175'),
    })
  ),
  asyncHandler(async (req, res) => {
    const habit = await Habit.create({
      ...req.validatedBody,
      userId: req.userId,
    });
    res.status(201).json({ habit });
  })
);

router.post(
  '/:id/toggle',
  validateBody(
    z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const habit = await Habit.findOne({ _id: req.params.id, userId: req.userId });
    if (!habit) throw new AppError('Habit not found.', 404);
    const date = req.validatedBody.date || toDateKey();
    const existing = await HabitLog.findOne({ userId: req.userId, habitId: habit._id, date });

    if (existing) {
      existing.completed = !existing.completed;
      await existing.save();
      return res.json({ date, habitId: habit._id, completed: existing.completed });
    }

    await HabitLog.create({
      userId: req.userId,
      habitId: habit._id,
      date,
      completed: true,
    });
    res.json({ date, habitId: habit._id, completed: true });
  })
);

router.put(
  '/:id',
  validateBody(
    z.object({
      title: z.string().trim().min(1).max(100).optional(),
      category: z.string().trim().max(40).optional(),
      targetDaysPerWeek: z.number().int().min(1).max(7).optional(),
      color: z.string().trim().max(20).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: req.validatedBody },
      { new: true }
    );
    if (!habit) throw new AppError('Habit not found.', 404);
    res.json({ habit });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const habit = await Habit.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!habit) throw new AppError('Habit not found.', 404);
    await HabitLog.deleteMany({ userId: req.userId, habitId: habit._id });
    res.json({ deleted: true, id: habit._id });
  })
);

export default router;
