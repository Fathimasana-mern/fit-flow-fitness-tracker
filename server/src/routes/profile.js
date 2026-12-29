import express from 'express';
import { z } from 'zod';
import { User, FitnessProfile, FitnessGoal, NutritionTarget } from '../models/index.js';
import { asyncHandler } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  calculateNutritionTargets,
  verifyMacroConsistency,
  HEALTH_CONTRAINDICATIONS,
} from '../utils/nutritionCalc.js';

const router = express.Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const [profile, goal, nutritionTarget] = await Promise.all([
      FitnessProfile.findOne({ userId: req.userId }),
      FitnessGoal.findOne({ userId: req.userId }),
      NutritionTarget.findOne({ userId: req.userId }),
    ]);
    res.json({ profile, goal, nutritionTarget });
  })
);

router.put(
  '/',
  validateBody(
    z.object({
      fullName: z.string().trim().min(2).max(120).optional(),
      age: z.number().int().min(13).max(110).optional(),
      dateOfBirth: z.string().nullable().optional(),
      gender: z.enum(['male', 'female', 'non_binary', 'prefer_not_to_say']).optional(),
      heightCm: z.number().min(90).max(250).optional(),
      currentWeightKg: z.number().min(25).max(350).optional(),
      activityLevel: z.enum(['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extremely_active']).optional(),
      healthFlags: z.array(z.enum(HEALTH_CONTRAINDICATIONS)).optional(),
      preferredActivities: z.array(z.string().trim().max(60)).optional(),
      typicalBedtime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
      typicalWakeTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
      sleepGoalHours: z.number().min(4).max(14).optional(),
      trainingFrequencyPerWeek: z.number().int().min(0).max(14).optional(),
      recoveryPreferences: z.array(z.string().trim().max(60)).optional(),
      recalculateTargets: z.boolean().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const { recalculateTargets, ...updates } = req.validatedBody;
    const existing = await FitnessProfile.findOne({ userId: req.userId });
    const goal = await FitnessGoal.findOne({ userId: req.userId });

    const merged = {
      age: updates.age ?? existing?.age ?? 28,
      gender: updates.gender ?? existing?.gender ?? 'prefer_not_to_say',
      heightCm: updates.heightCm ?? existing?.heightCm ?? 170,
      currentWeightKg: updates.currentWeightKg ?? existing?.currentWeightKg ?? 70,
      activityLevel: updates.activityLevel ?? existing?.activityLevel ?? 'moderately_active',
      healthFlags: updates.healthFlags ?? existing?.healthFlags ?? [],
    };

    const calc = calculateNutritionTargets({
      weightKg: merged.currentWeightKg,
      heightCm: merged.heightCm,
      age: merged.age,
      gender: merged.gender,
      activityLevel: merged.activityLevel,
      goalType: goal?.goalType || 'maintain_weight',
      pacePreference: goal?.pacePreference || 'moderate',
      healthFlags: merged.healthFlags,
    });

    if (updates.fullName) {
      await User.findByIdAndUpdate(req.userId, { $set: { fullName: updates.fullName } });
    }

    const profile = await FitnessProfile.findOneAndUpdate(
      { userId: req.userId },
      {
        $set: {
          ...updates,
          ...(updates.dateOfBirth !== undefined
            ? { dateOfBirth: updates.dateOfBirth ? new Date(updates.dateOfBirth) : null }
            : {}),
          estimatedBmr: calc.bmr,
          estimatedTdee: calc.tdee,
          activityFactor: calc.activityFactor,
          bmrFormulaUsed: calc.formulaUsed,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    let nutritionTarget = await NutritionTarget.findOne({ userId: req.userId });
    if (recalculateTargets) {
      nutritionTarget = await NutritionTarget.findOneAndUpdate(
        { userId: req.userId },
        {
          $set: {
            dailyCalories: calc.dailyCalories,
            proteinGrams: calc.proteinGrams,
            carbsGrams: calc.carbsGrams,
            fatGrams: calc.fatGrams,
            fibreGrams: calc.fibreGrams,
            waterMl: calc.waterMl,
            isCustomized: false,
            estimatedBmr: calc.bmr,
            estimatedTdee: calc.tdee,
            calculationNote: calc.explanation,
          },
        },
        { upsert: true, new: true }
      );
    }

    res.json({ profile, nutritionTarget, calculation: calc });
  })
);

router.put(
  '/goal',
  validateBody(
    z.object({
      goalType: z.enum(['lose_weight', 'gain_weight', 'build_muscle', 'maintain_weight', 'improve_fitness']),
      targetWeightKg: z.number().min(25).max(350).nullable().optional(),
      desiredTimelineWeeks: z.number().int().min(2).max(156).nullable().optional(),
      fitnessExperience: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
      primaryFocus: z.string().trim().max(200).optional(),
      pacePreference: z.enum(['gentle', 'moderate']).optional(),
      recalculateTargets: z.boolean().default(true),
    })
  ),
  asyncHandler(async (req, res) => {
    const profile = await FitnessProfile.findOne({ userId: req.userId });
    const calc = calculateNutritionTargets({
      weightKg: profile?.currentWeightKg || 70,
      heightCm: profile?.heightCm || 170,
      age: profile?.age || 28,
      gender: profile?.gender || 'prefer_not_to_say',
      activityLevel: profile?.activityLevel || 'moderately_active',
      goalType: req.validatedBody.goalType,
      pacePreference: req.validatedBody.pacePreference || 'moderate',
      healthFlags: profile?.healthFlags || [],
    });

    const goal = await FitnessGoal.findOneAndUpdate(
      { userId: req.userId },
      {
        $set: {
          goalType: calc.eligibility.effectiveGoalType,
          requestedGoalType: req.validatedBody.goalType,
          targetWeightKg: req.validatedBody.targetWeightKg ?? null,
          desiredTimelineWeeks: req.validatedBody.desiredTimelineWeeks ?? null,
          fitnessExperience: req.validatedBody.fitnessExperience ?? 'beginner',
          primaryFocus: req.validatedBody.primaryFocus ?? '',
          pacePreference: req.validatedBody.pacePreference ?? 'moderate',
          eligibilityNotices: calc.eligibility.notices,
          wasAdjustedForSafety: calc.eligibility.wasAdjustedForSafety,
        },
      },
      { upsert: true, new: true }
    );

    let nutritionTarget = await NutritionTarget.findOne({ userId: req.userId });
    if (req.validatedBody.recalculateTargets) {
      nutritionTarget = await NutritionTarget.findOneAndUpdate(
        { userId: req.userId },
        {
          $set: {
            dailyCalories: calc.dailyCalories,
            proteinGrams: calc.proteinGrams,
            carbsGrams: calc.carbsGrams,
            fatGrams: calc.fatGrams,
            fibreGrams: calc.fibreGrams,
            waterMl: calc.waterMl,
            isCustomized: false,
            estimatedBmr: calc.bmr,
            estimatedTdee: calc.tdee,
            calculationNote: calc.explanation,
          },
        },
        { upsert: true, new: true }
      );
    }

    res.json({ goal, nutritionTarget, calculation: calc });
  })
);

router.put(
  '/nutrition-target',
  validateBody(
    z.object({
      proteinGrams: z.number().min(20).max(600),
      carbsGrams: z.number().min(0).max(1200),
      fatGrams: z.number().min(15).max(400),
      fibreGrams: z.number().min(5).max(120),
      waterMl: z.number().min(500).max(10000),
    })
  ),
  asyncHandler(async (req, res) => {
    const { proteinGrams, carbsGrams, fatGrams, fibreGrams, waterMl } = req.validatedBody;
    const consistentCalories = verifyMacroConsistency({ proteinGrams, carbsGrams, fatGrams });
    const profile = await FitnessProfile.findOne({ userId: req.userId });

    const nutritionTarget = await NutritionTarget.findOneAndUpdate(
      { userId: req.userId },
      {
        $set: {
          dailyCalories: consistentCalories,
          proteinGrams: Math.round(proteinGrams),
          carbsGrams: Math.round(carbsGrams),
          fatGrams: Math.round(fatGrams),
          fibreGrams: Math.round(fibreGrams),
          waterMl: Math.round(waterMl),
          isCustomized: true,
          estimatedBmr: profile?.estimatedBmr || 0,
          estimatedTdee: profile?.estimatedTdee || 0,
          calculationNote: `Custom macro targets saved. Total calories match (Protein × 4) + (Carbs × 4) + (Fat × 9) = ${consistentCalories} kcal.`,
        },
      },
      { upsert: true, new: true }
    );

    res.json({ nutritionTarget });
  })
);

export default router;
