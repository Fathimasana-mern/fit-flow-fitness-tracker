import express from 'express';
import { z } from 'zod';
import { MenstrualCycleLog } from '../models/index.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = express.Router();
router.use(requireAuth);

const cycleSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  cycleLengthDays: z.number().int().min(15).max(90).nullable().optional(),
  flowIntensity: z.enum(['light', 'moderate', 'heavy', 'spotting', 'unspecified']).default('unspecified'),
  symptoms: z.array(z.string().trim().max(50)).default([]),
  mood: z.string().trim().max(80).default(''),
  energyLevel: z.number().int().min(1).max(5).default(3),
  notes: z.string().trim().max(600).default(''),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const logs = await MenstrualCycleLog.find({ userId: req.userId }).sort({ startDate: -1 }).limit(100);
    res.json({
      logs,
      privacyNote:
        'Cycle logs are stored privately for your personal reference only, separate from general dashboard summaries. FitFlow does not make medical predictions or diagnose conditions.',
    });
  })
);

router.post(
  '/',
  validateBody(cycleSchema),
  asyncHandler(async (req, res) => {
    const log = await MenstrualCycleLog.create({
      ...req.validatedBody,
      userId: req.userId,
    });
    res.status(201).json({ log });
  })
);

router.put(
  '/:id',
  validateBody(cycleSchema.partial()),
  asyncHandler(async (req, res) => {
    const log = await MenstrualCycleLog.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: req.validatedBody },
      { new: true }
    );
    if (!log) throw new AppError('Cycle entry not found.', 404);
    res.json({ log });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const log = await MenstrualCycleLog.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!log) throw new AppError('Cycle entry not found.', 404);
    res.json({ deleted: true, id: log._id });
  })
);

export default router;
