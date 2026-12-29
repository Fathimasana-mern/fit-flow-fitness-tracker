import express from 'express';
import { z } from 'zod';
import { Food } from '../models/index.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = express.Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim();
    const category = String(req.query.category || '').trim();
    const state = String(req.query.state || '').trim();
    const source = String(req.query.source || '').trim(); // 'all' | 'reference' | 'custom'

    const filter = {
      $or: [{ isPublic: true }, { createdBy: req.userId }],
    };

    if (source === 'reference') {
      delete filter.$or;
      filter.isPublic = true;
      filter.sourceType = 'reference_catalog';
    } else if (source === 'custom') {
      delete filter.$or;
      filter.createdBy = req.userId;
      filter.sourceType = 'user_custom';
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (state && ['raw', 'cooked', 'packaged', 'prepared'].includes(state)) {
      filter.state = state;
    }

    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$and = [
        {
          $or: [
            { name: { $regex: escaped, $options: 'i' } },
            { brand: { $regex: escaped, $options: 'i' } },
            { category: { $regex: escaped, $options: 'i' } },
          ],
        },
      ];
    }

    const foods = await Food.find(filter).sort({ sourceType: 1, name: 1 }).limit(100);
    res.json({
      foods,
      meta: {
        note: 'Reference items cite USDA FoodData Central (SR Legacy). Custom items are user-entered manual estimates.',
      },
    });
  })
);

const createFoodSchema = z.object({
  name: z.string().trim().min(1).max(160),
  brand: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).default('Custom'),
  state: z.enum(['raw', 'cooked', 'packaged', 'prepared']).default('cooked'),
  servingSizeGrams: z.number().min(1).max(5000).default(100),
  servingLabel: z.string().trim().max(60).default('100 g'),
  nutritionPer100g: z.object({
    calories: z.number().min(0).max(1200),
    protein: z.number().min(0).max(100),
    carbs: z.number().min(0).max(100),
    fat: z.number().min(0).max(100),
    fibre: z.number().min(0).max(100).default(0),
  }),
  dataSource: z.string().trim().max(160).optional(),
});

router.post(
  '/',
  validateBody(createFoodSchema),
  asyncHandler(async (req, res) => {
    const body = req.validatedBody;
    const food = await Food.create({
      ...body,
      sourceType: 'user_custom',
      dataSource: body.dataSource || 'User-entered manual estimate',
      isPublic: false,
      createdBy: req.userId,
    });
    res.status(201).json({ food });
  })
);

router.put(
  '/:id',
  validateBody(createFoodSchema.partial()),
  asyncHandler(async (req, res) => {
    const food = await Food.findOne({ _id: req.params.id, createdBy: req.userId });
    if (!food) {
      throw new AppError('Custom food item not found or not editable.', 404);
    }
    Object.assign(food, req.validatedBody);
    await food.save();
    res.json({ food });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const food = await Food.findOneAndDelete({ _id: req.params.id, createdBy: req.userId });
    if (!food) {
      throw new AppError('Custom food item not found or cannot be deleted.', 404);
    }
    res.json({ deleted: true, id: food._id });
  })
);

export default router;
