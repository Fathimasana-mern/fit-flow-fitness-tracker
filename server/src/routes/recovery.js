import express from 'express';
import { z } from 'zod';
import { RecoveryLog } from '../models/index.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { toDateKey } from '../utils/date.js';

const router = express.Router();
router.use(requireAuth);

const recoverySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  muscleSoreness: z.number().int().min(1).max(5),
  energyLevel: z.number().int().min(1).max(5),
  fatigue: z.number().int().min(1).max(5),
  stress: z.number().int().min(1).max(5),
  overallFeeling: z.number().int().min(1).max(5),
  isRestDay: z.boolean().default(false),
  notes: z.string().trim().max(600).default(''),
});

function buildNonMedicalInsight(logs) {
  if (!logs.length) {
    return 'Log a few daily check-ins to spot simple patterns in your energy, soreness, and rest days.';
  }
  const recent = logs.slice(0, 7);
  const avgEnergy = recent.reduce((s, l) => s + l.energyLevel, 0) / recent.length;
  const avgSoreness = recent.reduce((s, l) => s + l.muscleSoreness, 0) / recent.length;
  const avgStress = recent.reduce((s, l) => s + l.stress, 0) / recent.length;
  const restDays = recent.filter((l) => l.isRestDay).length;

  const hints = [];
  if (avgSoreness >= 3.8) hints.push('you have noted elevated muscle soreness recently—light mobility or an easy walk may feel supportive');
  if (avgEnergy <= 2.3) hints.push('your self-reported energy has dipped—prioritizing regular sleep windows and hydration could help');
  if (avgStress >= 3.8) hints.push('stress ratings have been higher lately—gentle recovery habits like stretching or breathing breaks are worth considering');
  if (restDays === 0 && recent.length >= 6) hints.push('no rest days were logged this week—scheduling a lighter day can support balance');

  if (!hints.length) {
    return 'Your recent subjective check-ins look steady overall. Continue listening to your body and adjusting training intensity as needed.';
  }
  return `Observation from your notes (not medical advice): ${hints.join('; ')}.`;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = { userId: req.userId };
    if (req.query.date) filter.date = toDateKey(req.query.date);
    else if (req.query.from && req.query.to) {
      filter.date = { $gte: toDateKey(req.query.from), $lte: toDateKey(req.query.to) };
    }
    const logs = await RecoveryLog.find(filter).sort({ date: -1 }).limit(180);
    const avg = (key) =>
      logs.length ? Math.round((logs.reduce((s, l) => s + l[key], 0) / logs.length) * 10) / 10 : 0;

    res.json({
      logs,
      averages: {
        muscleSoreness: avg('muscleSoreness'),
        energyLevel: avg('energyLevel'),
        fatigue: avg('fatigue'),
        stress: avg('stress'),
        overallFeeling: avg('overallFeeling'),
        restDays: logs.filter((l) => l.isRestDay).length,
      },
      insight: buildNonMedicalInsight(logs),
      disclaimer:
        'These entries reflect your personal notes and subjective feelings only—FitFlow does not diagnose medical or physiological recovery status.',
    });
  })
);

router.post(
  '/',
  validateBody(recoverySchema),
  asyncHandler(async (req, res) => {
    const body = req.validatedBody;
    const date = body.date || toDateKey();
    const log = await RecoveryLog.findOneAndUpdate(
      { userId: req.userId, date },
      { $set: { ...body, date, userId: req.userId } },
      { upsert: true, new: true, runValidators: true }
    );
    res.status(201).json({ log });
  })
);

router.put(
  '/:id',
  validateBody(recoverySchema.partial()),
  asyncHandler(async (req, res) => {
    const log = await RecoveryLog.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: req.validatedBody },
      { new: true, runValidators: true }
    );
    if (!log) throw new AppError('Recovery log not found.', 404);
    res.json({ log });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const log = await RecoveryLog.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!log) throw new AppError('Recovery log not found.', 404);
    res.json({ deleted: true, id: log._id });
  })
);

export default router;
