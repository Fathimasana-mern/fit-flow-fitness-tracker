import express from 'express';
import { z } from 'zod';
import { ActivityLog } from '../models/index.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { toDateKey } from '../utils/date.js';

const router = express.Router();
router.use(requireAuth);

const activitySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  activityType: z.enum(['steps', 'walking', 'running', 'cycling', 'swimming', 'cardio', 'sports', 'yoga', 'other']),
  activityName: z.string().trim().min(1).max(120),
  durationMin: z.number().min(0).max(1440).default(0),
  distanceKm: z.number().min(0).max(500).default(0),
  steps: z.number().int().min(0).max(150000).default(0),
  estimatedCaloriesBurned: z.number().min(0).max(10000).default(0),
  isCardio: z.boolean().optional(),
  notes: z.string().trim().max(400).default(''),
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
    const logs = await ActivityLog.find(filter).sort({ date: -1, createdAt: -1 }).limit(200);
    const summary = logs.reduce(
      (acc, l) => {
        acc.steps += l.steps || 0;
        acc.distanceKm += l.distanceKm || 0;
        acc.durationMin += l.durationMin || 0;
        acc.cardioMin += l.isCardio ? l.durationMin || 0 : 0;
        acc.estimatedCaloriesBurned += l.estimatedCaloriesBurned || 0;
        return acc;
      },
      { steps: 0, distanceKm: 0, durationMin: 0, cardioMin: 0, estimatedCaloriesBurned: 0 }
    );
    summary.distanceKm = Math.round(summary.distanceKm * 100) / 100;
    summary.estimatedCaloriesBurned = Math.round(summary.estimatedCaloriesBurned);

    res.json({
      logs,
      summary,
      note: 'Estimated activity calories are shown for reference only and are NOT added back to your daily nutrition target to prevent double-counting.',
    });
  })
);

router.post(
  '/',
  validateBody(activitySchema),
  asyncHandler(async (req, res) => {
    const body = req.validatedBody;
    const isCardio =
      body.isCardio ?? ['running', 'cycling', 'swimming', 'cardio'].includes(body.activityType);

    const log = await ActivityLog.create({
      ...body,
      date: body.date || toDateKey(),
      isCardio,
      userId: req.userId,
    });
    res.status(201).json({ log });
  })
);

router.put(
  '/:id',
  validateBody(activitySchema.partial()),
  asyncHandler(async (req, res) => {
    const log = await ActivityLog.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: req.validatedBody },
      { new: true, runValidators: true }
    );
    if (!log) throw new AppError('Activity log not found.', 404);
    res.json({ log });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const log = await ActivityLog.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!log) throw new AppError('Activity log not found.', 404);
    res.json({ deleted: true, id: log._id });
  })
);

export default router;
