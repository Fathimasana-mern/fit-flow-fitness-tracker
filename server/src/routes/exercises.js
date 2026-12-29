import express from 'express';
import { z } from 'zod';
import { Exercise, EXERCISE_CATEGORIES } from '../models/index.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = express.Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const category = String(req.query.category || '').trim();
    const q = String(req.query.q || '').trim();

    const filter = { $or: [{ isPublic: true }, { createdBy: req.userId }] };
    if (category && category !== 'All') filter.category = category;
    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.name = { $regex: escaped, $options: 'i' };
    }

    const exercises = await Exercise.find(filter).sort({ category: 1, name: 1 });
    res.json({ exercises, categories: EXERCISE_CATEGORIES });
  })
);

router.post(
  '/',
  validateBody(
    z.object({
      name: z.string().trim().min(2).max(120),
      category: z.enum(EXERCISE_CATEGORIES),
      equipment: z.string().trim().max(80).default('Bodyweight'),
      muscleGroups: z.array(z.string().trim().max(40)).default([]),
      instructions: z.string().trim().max(600).default(''),
      isCardio: z.boolean().default(false),
    })
  ),
  asyncHandler(async (req, res) => {
    const exercise = await Exercise.create({
      ...req.validatedBody,
      isPublic: false,
      createdBy: req.userId,
    });
    res.status(201).json({ exercise });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const exercise = await Exercise.findOneAndDelete({ _id: req.params.id, createdBy: req.userId });
    if (!exercise) throw new AppError('Custom exercise not found.', 404);
    res.json({ deleted: true, id: exercise._id });
  })
);

export default router;
