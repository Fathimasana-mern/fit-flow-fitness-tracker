import express from 'express';
import { z } from 'zod';
import { Workout } from '../models/index.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = express.Router();
router.use(requireAuth);

const routineSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).default(''),
  scheduledDays: z.array(z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])).default([]),
  estimatedDurationMin: z.number().int().min(5).max(300).default(45),
  exercises: z
    .array(
      z.object({
        exerciseId: z.string().nullable().optional(),
        exerciseName: z.string().trim().min(1).max(120),
        category: z.string().trim().default('Full Body'),
        targetSets: z.number().int().min(1).max(30).default(3),
        targetReps: z.string().trim().max(30).default('10'),
        targetWeightKg: z.number().min(0).max(1000).default(0),
        restSeconds: z.number().int().min(0).max(600).default(90),
        notes: z.string().trim().max(240).default(''),
      })
    )
    .default([]),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const workouts = await Workout.find({ userId: req.userId }).sort({ updatedAt: -1 });
    res.json({ workouts });
  })
);

router.post(
  '/',
  validateBody(routineSchema),
  asyncHandler(async (req, res) => {
    const workout = await Workout.create({
      ...req.validatedBody,
      userId: req.userId,
    });
    res.status(201).json({ workout });
  })
);

router.put(
  '/:id',
  validateBody(routineSchema.partial()),
  asyncHandler(async (req, res) => {
    const workout = await Workout.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: req.validatedBody },
      { new: true, runValidators: true }
    );
    if (!workout) throw new AppError('Workout routine not found.', 404);
    res.json({ workout });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const workout = await Workout.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!workout) throw new AppError('Workout routine not found.', 404);
    res.json({ deleted: true, id: workout._id });
  })
);

export default router;
