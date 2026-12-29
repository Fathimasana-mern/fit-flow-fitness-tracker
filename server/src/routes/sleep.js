import express from 'express';
import { z } from 'zod';
import { SleepLog, FitnessProfile } from '../models/index.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { toDateKey } from '../utils/date.js';

const router = express.Router();
router.use(requireAuth);

function computeDurationHours(bedtime, wakeTime) {
  const [bh, bm] = bedtime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  const bedMin = bh * 60 + bm;
  const wakeMin = wh * 60 + wm;
  let diff = wakeMin - bedMin;
  if (diff <= 0) diff += 24 * 60;
  return Math.round((diff / 60) * 100) / 100;
}

const sleepSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  bedtime: z.string().regex(/^\d{2}:\d{2}$/),
  wakeTime: z.string().regex(/^\d{2}:\d{2}$/),
  durationHours: z.number().min(0.25).max(24).optional(),
  quality: z.number().int().min(1).max(5),
  awakenings: z.number().int().min(0).max(30).default(0),
  notes: z.string().trim().max(500).default(''),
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
    const [logs, profile] = await Promise.all([
      SleepLog.find(filter).sort({ date: -1, createdAt: -1 }).limit(180),
      FitnessProfile.findOne({ userId: req.userId }),
    ]);

    const avgHours = logs.length
      ? Math.round((logs.reduce((s, l) => s + l.durationHours, 0) / logs.length) * 10) / 10
      : 0;
    const avgQuality = logs.length
      ? Math.round((logs.reduce((s, l) => s + l.quality, 0) / logs.length) * 10) / 10
      : 0;

    res.json({
      logs,
      stats: {
        avgHours,
        avgQuality,
        goalHours: profile?.sleepGoalHours || 8,
        entries: logs.length,
      },
    });
  })
);

router.post(
  '/',
  validateBody(sleepSchema),
  asyncHandler(async (req, res) => {
    const body = req.validatedBody;
    const durationHours = body.durationHours ?? computeDurationHours(body.bedtime, body.wakeTime);
    const log = await SleepLog.create({
      ...body,
      date: body.date || toDateKey(),
      durationHours,
      userId: req.userId,
    });
    res.status(201).json({ log });
  })
);

router.put(
  '/:id',
  validateBody(sleepSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await SleepLog.findOne({ _id: req.params.id, userId: req.userId });
    if (!existing) throw new AppError('Sleep record not found.', 404);
    Object.assign(existing, req.validatedBody);
    if (!req.validatedBody.durationHours && (req.validatedBody.bedtime || req.validatedBody.wakeTime)) {
      existing.durationHours = computeDurationHours(existing.bedtime, existing.wakeTime);
    }
    await existing.save();
    res.json({ log: existing });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const log = await SleepLog.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!log) throw new AppError('Sleep record not found.', 404);
    res.json({ deleted: true, id: log._id });
  })
);

export default router;
