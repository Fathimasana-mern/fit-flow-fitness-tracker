import express from 'express';
import { z } from 'zod';
import { WaterLog, NutritionTarget } from '../models/index.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { toDateKey } from '../utils/date.js';

const router = express.Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const date = toDateKey(req.query.date || new Date());
    const [logs, target] = await Promise.all([
      WaterLog.find({ userId: req.userId, date }).sort({ createdAt: -1 }),
      NutritionTarget.findOne({ userId: req.userId }),
    ]);
    const totalMl = logs.reduce((sum, l) => sum + (l.amountMl || 0), 0);
    res.json({ date, logs, totalMl, targetMl: target?.waterMl || 2500 });
  })
);

router.post(
  '/',
  validateBody(
    z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      amountMl: z.number().int().min(10).max(5000),
      note: z.string().trim().max(120).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const log = await WaterLog.create({
      userId: req.userId,
      date: req.validatedBody.date || toDateKey(),
      amountMl: req.validatedBody.amountMl,
      note: req.validatedBody.note || '',
    });
    res.status(201).json({ log });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const log = await WaterLog.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!log) throw new AppError('Water entry not found.', 404);
    res.json({ deleted: true, id: log._id });
  })
);

export default router;
