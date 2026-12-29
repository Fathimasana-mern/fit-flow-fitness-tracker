import express from 'express';
import { z } from 'zod';
import { Food, FoodLog, NutritionTarget } from '../models/index.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { toDateKey } from '../utils/date.js';

const router = express.Router();
router.use(requireAuth);

function round1(val) {
  return Math.round((Number(val) || 0) * 10) / 10;
}

const createLogSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snacks']),
  foodId: z.string().nullable().optional(),
  foodName: z.string().trim().min(1).max(160).optional(),
  preparationState: z.enum(['raw', 'cooked', 'packaged', 'prepared']).default('cooked'),
  inputMode: z.enum(['grams', 'servings']).default('grams'),
  quantity: z.number().min(0.1).max(5000),
  servingSizeGrams: z.number().min(1).max(5000).optional(),
  servingLabel: z.string().trim().max(60).optional(),
  manualNutritionPer100g: z
    .object({
      calories: z.number().min(0).max(1200),
      protein: z.number().min(0).max(100),
      carbs: z.number().min(0).max(100),
      fat: z.number().min(0).max(100),
      fibre: z.number().min(0).max(100).default(0),
    })
    .optional(),
  saveAsCustomFood: z.boolean().optional(),
  notes: z.string().trim().max(400).optional(),
});

function summarizeLogs(logs) {
  const meals = { breakfast: [], lunch: [], dinner: [], snacks: [] };
  const totals = { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 };

  for (const log of logs) {
    if (meals[log.mealType]) meals[log.mealType].push(log);
    totals.calories += log.totals.calories || 0;
    totals.protein += log.totals.protein || 0;
    totals.carbs += log.totals.carbs || 0;
    totals.fat += log.totals.fat || 0;
    totals.fibre += log.totals.fibre || 0;
  }

  return {
    meals,
    totals: {
      calories: Math.round(totals.calories),
      protein: round1(totals.protein),
      carbs: round1(totals.carbs),
      fat: round1(totals.fat),
      fibre: round1(totals.fibre),
    },
  };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const date = toDateKey(req.query.date || new Date());
    const [logs, target] = await Promise.all([
      FoodLog.find({ userId: req.userId, date }).sort({ createdAt: 1 }),
      NutritionTarget.findOne({ userId: req.userId }),
    ]);

    const summary = summarizeLogs(logs);
    res.json({ date, logs, ...summary, target });
  })
);

router.post(
  '/',
  validateBody(createLogSchema),
  asyncHandler(async (req, res) => {
    const body = req.validatedBody;
    const date = body.date || toDateKey();

    let foodDoc = null;
    if (body.foodId) {
      foodDoc = await Food.findOne({
        _id: body.foodId,
        $or: [{ isPublic: true }, { createdBy: req.userId }],
      });
      if (!foodDoc) {
        throw new AppError('Selected food item was not found.', 404);
      }
    }

    const base = foodDoc ? foodDoc.nutritionPer100g : body.manualNutritionPer100g;
    if (!base) {
      throw new AppError('Please select a food from the catalog or provide nutrition values per 100 g.', 400);
    }

    if (!foodDoc && !body.foodName) {
      throw new AppError('Food name is required for manual entries.', 400);
    }

    const servingSizeGrams = body.servingSizeGrams ?? foodDoc?.servingSizeGrams ?? 100;
    const servingLabel = body.servingLabel ?? foodDoc?.servingLabel ?? `${servingSizeGrams} g`;
    const gramsConsumed =
      body.inputMode === 'servings' ? round1(body.quantity * servingSizeGrams) : round1(body.quantity);
    const factor = gramsConsumed / 100;

    if (!foodDoc && body.saveAsCustomFood) {
      foodDoc = await Food.create({
        name: body.foodName,
        category: 'Custom',
        state: body.preparationState,
        servingSizeGrams,
        servingLabel,
        nutritionPer100g: base,
        sourceType: 'user_custom',
        dataSource: 'User-entered manual estimate',
        isPublic: false,
        createdBy: req.userId,
      });
    }

    const entry = await FoodLog.create({
      userId: req.userId,
      date,
      mealType: body.mealType,
      foodId: foodDoc?._id || null,
      foodName: foodDoc ? foodDoc.name : body.foodName,
      preparationState: body.preparationState || foodDoc?.state || 'cooked',
      inputMode: body.inputMode,
      quantity: body.quantity,
      servingSizeGrams,
      servingLabel,
      gramsConsumed,
      totals: {
        calories: Math.round(base.calories * factor),
        protein: round1(base.protein * factor),
        carbs: round1(base.carbs * factor),
        fat: round1(base.fat * factor),
        fibre: round1((base.fibre || 0) * factor),
      },
      sourceType: foodDoc ? foodDoc.sourceType : 'user_custom',
      dataSource: foodDoc ? foodDoc.dataSource : 'User-entered manual estimate',
      notes: body.notes || '',
    });

    res.status(201).json({ entry });
  })
);

router.put(
  '/:id',
  validateBody(
    z.object({
      mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snacks']).optional(),
      preparationState: z.enum(['raw', 'cooked', 'packaged', 'prepared']).optional(),
      inputMode: z.enum(['grams', 'servings']).optional(),
      quantity: z.number().min(0.1).max(5000).optional(),
      notes: z.string().trim().max(400).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const entry = await FoodLog.findOne({ _id: req.params.id, userId: req.userId });
    if (!entry) {
      throw new AppError('Food log entry not found.', 404);
    }

    const oldGrams = entry.gramsConsumed || 1;
    const perGram = {
      calories: entry.totals.calories / oldGrams,
      protein: entry.totals.protein / oldGrams,
      carbs: entry.totals.carbs / oldGrams,
      fat: entry.totals.fat / oldGrams,
      fibre: (entry.totals.fibre || 0) / oldGrams,
    };

    const nextMode = req.validatedBody.inputMode ?? entry.inputMode;
    const nextQty = req.validatedBody.quantity ?? entry.quantity;
    const nextGrams =
      nextMode === 'servings' ? round1(nextQty * (entry.servingSizeGrams || 100)) : round1(nextQty);

    entry.mealType = req.validatedBody.mealType ?? entry.mealType;
    entry.preparationState = req.validatedBody.preparationState ?? entry.preparationState;
    entry.inputMode = nextMode;
    entry.quantity = nextQty;
    entry.gramsConsumed = nextGrams;
    entry.totals = {
      calories: Math.round(perGram.calories * nextGrams),
      protein: round1(perGram.protein * nextGrams),
      carbs: round1(perGram.carbs * nextGrams),
      fat: round1(perGram.fat * nextGrams),
      fibre: round1(perGram.fibre * nextGrams),
    };
    if (req.validatedBody.notes !== undefined) entry.notes = req.validatedBody.notes;

    await entry.save();
    res.json({ entry });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const entry = await FoodLog.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!entry) {
      throw new AppError('Food log entry not found.', 404);
    }
    res.json({ deleted: true, id: entry._id });
  })
);

export default router;
