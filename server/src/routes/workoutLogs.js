import express from 'express';
import { z } from 'zod';
import { WorkoutLog } from '../models/index.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { toDateKey } from '../utils/date.js';

const router = express.Router();
router.use(requireAuth);

function computeVolume(exercises = []) {
  let vol = 0;
  for (const ex of exercises) {
    for (const s of ex.sets || []) {
      if (s.completed !== false) {
        vol += (Number(s.reps) || 0) * (Number(s.weightKg) || 0);
      }
    }
  }
  return Math.round(vol);
}

const logSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  workoutId: z.string().nullable().optional(),
  title: z.string().trim().min(1).max(140),
  durationMin: z.number().int().min(1).max(600),
  perceivedEffort: z.number().int().min(1).max(10).default(6),
  notes: z.string().trim().max(600).default(''),
  exercises: z
    .array(
      z.object({
        exerciseId: z.string().nullable().optional(),
        exerciseName: z.string().trim().min(1).max(120),
        category: z.string().trim().default('Full Body'),
        notes: z.string().trim().max(240).default(''),
        sets: z.array(
          z.object({
            setNumber: z.number().int().min(1),
            reps: z.number().int().min(0).max(500).default(0),
            weightKg: z.number().min(0).max(1000).default(0),
            restSeconds: z.number().int().min(0).max(600).default(90),
            completed: z.boolean().default(true),
          })
        ),
      })
    )
    .default([]),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = { userId: req.userId };
    if (req.query.date) {
      filter.date = toDateKey(req.query.date);
    } else if (req.query.from && req.query.to) {
      filter.date = { $gte: toDateKey(req.query.from), $lte: toDateKey(req.query.to) };
    }
    const logs = await WorkoutLog.find(filter).sort({ date: -1, createdAt: -1 }).limit(150);
    res.json({ logs });
  })
);

router.get(
  '/records',
  asyncHandler(async (req, res) => {
    const logs = await WorkoutLog.find({ userId: req.userId }).sort({ date: 1 });
    const recordsMap = new Map();
    const progressionMap = new Map();

    for (const log of logs) {
      for (const ex of log.exercises || []) {
        const key = ex.exerciseName.toLowerCase();
        let bestSet = null;
        let sessionVolume = 0;

        for (const s of ex.sets || []) {
          if (s.completed === false) continue;
          const weight = Number(s.weightKg) || 0;
          const reps = Number(s.reps) || 0;
          const est1RM = weight > 0 ? Math.round(weight * (1 + reps / 30)) : 0;
          sessionVolume += weight * reps;

          if (!bestSet || est1RM > bestSet.est1RM || (est1RM === bestSet.est1RM && weight > bestSet.weightKg)) {
            bestSet = { weightKg: weight, reps, est1RM, date: log.date };
          }
        }

        if (bestSet) {
          const prev = recordsMap.get(key);
          if (!prev || bestSet.est1RM > prev.est1RM || (bestSet.est1RM === prev.est1RM && bestSet.reps > prev.reps)) {
            recordsMap.set(key, {
              exerciseName: ex.exerciseName,
              category: ex.category,
              ...bestSet,
            });
          }

          if (!progressionMap.has(key)) progressionMap.set(key, []);
          progressionMap.get(key).push({
            date: log.date,
            maxWeightKg: Math.max(...(ex.sets || []).map((s) => Number(s.weightKg) || 0), 0),
            est1RM: bestSet.est1RM,
            volumeKg: Math.round(sessionVolume),
          });
        }
      }
    }

    res.json({
      personalRecords: Array.from(recordsMap.values()).sort((a, b) => b.est1RM - a.est1RM),
      progression: Object.fromEntries(progressionMap.entries()),
    });
  })
);

router.post(
  '/',
  validateBody(logSchema),
  asyncHandler(async (req, res) => {
    const body = req.validatedBody;
    const log = await WorkoutLog.create({
      ...body,
      date: body.date || toDateKey(),
      totalVolumeKg: computeVolume(body.exercises),
      userId: req.userId,
    });
    res.status(201).json({ log });
  })
);

router.put(
  '/:id',
  validateBody(logSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await WorkoutLog.findOne({ _id: req.params.id, userId: req.userId });
    if (!existing) throw new AppError('Workout log not found.', 404);
    Object.assign(existing, req.validatedBody);
    existing.totalVolumeKg = computeVolume(existing.exercises);
    await existing.save();
    res.json({ log: existing });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const log = await WorkoutLog.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!log) throw new AppError('Workout log not found.', 404);
    res.json({ deleted: true, id: log._id });
  })
);

export default router;
