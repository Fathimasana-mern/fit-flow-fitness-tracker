import express from 'express';
import { z } from 'zod';
import { User, FitnessProfile, FitnessGoal, NutritionTarget, BodyMeasurement } from '../models/index.js';
import { asyncHandler } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  calculateNutritionTargets,
  ACTIVITY_FACTORS,
  HEALTH_CONTRAINDICATIONS,
} from '../utils/nutritionCalc.js';
import { toDateKey } from '../utils/date.js';

const router = express.Router();
router.use(requireAuth);

const calcPreviewSchema = z.object({
  age: z.number().int().min(13).max(110),
  gender: z.enum(['male', 'female', 'non_binary', 'prefer_not_to_say']).default('prefer_not_to_say'),
  heightCm: z.number().min(90).max(250),
  currentWeightKg: z.number().min(25).max(350),
  activityLevel: z.enum(['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extremely_active']),
  goalType: z.enum(['lose_weight', 'gain_weight', 'build_muscle', 'maintain_weight', 'improve_fitness']).default('maintain_weight'),
  pacePreference: z.enum(['gentle', 'moderate']).default('moderate'),
  healthFlags: z.array(z.enum(HEALTH_CONTRAINDICATIONS)).default([]),
  customMacros: z
    .object({
      proteinGrams: z.number().min(20).max(600),
      carbsGrams: z.number().min(0).max(1200),
      fatGrams: z.number().min(15).max(400),
      fibreGrams: z.number().min(5).max(120).optional(),
      waterMl: z.number().min(500).max(10000).optional(),
    })
    .nullable()
    .optional(),
});

router.get('/meta', (_req, res) => {
  res.json({
    activityFactors: ACTIVITY_FACTORS,
    healthContraindications: HEALTH_CONTRAINDICATIONS,
  });
});

router.post(
  '/calculate',
  validateBody(calcPreviewSchema),
  asyncHandler(async (req, res) => {
    const body = req.validatedBody;
    const result = calculateNutritionTargets({
      weightKg: body.currentWeightKg,
      heightCm: body.heightCm,
      age: body.age,
      gender: body.gender,
      activityLevel: body.activityLevel,
      goalType: body.goalType,
      pacePreference: body.pacePreference,
      healthFlags: body.healthFlags,
      customMacros: body.customMacros || null,
    });
    res.json(result);
  })
);

const completeSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  age: z.number().int().min(13).max(110),
  dateOfBirth: z.string().nullable().optional(),
  gender: z.enum(['male', 'female', 'non_binary', 'prefer_not_to_say']).default('prefer_not_to_say'),
  heightCm: z.number().min(90).max(250),
  currentWeightKg: z.number().min(25).max(350),
  activityLevel: z.enum(['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extremely_active']),
  goalType: z.enum(['lose_weight', 'gain_weight', 'build_muscle', 'maintain_weight', 'improve_fitness']),
  targetWeightKg: z.number().min(25).max(350).nullable().optional(),
  desiredTimelineWeeks: z.number().int().min(2).max(156).nullable().optional(),
  fitnessExperience: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  primaryFocus: z.string().trim().max(200).optional(),
  pacePreference: z.enum(['gentle', 'moderate']).default('moderate'),
  healthFlags: z.array(z.enum(HEALTH_CONTRAINDICATIONS)).default([]),
  customMacros: z
    .object({
      proteinGrams: z.number().min(20).max(600),
      carbsGrams: z.number().min(0).max(1200),
      fatGrams: z.number().min(15).max(400),
      fibreGrams: z.number().min(5).max(120).optional(),
      waterMl: z.number().min(500).max(10000).optional(),
    })
    .nullable()
    .optional(),
  preferredActivities: z.array(z.string().trim().max(60)).default([]),
  weeklyRoutine: z
    .array(
      z.object({
        day: z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
        activities: z.array(z.string()).default([]),
        focus: z.string().max(100).default(''),
      })
    )
    .default([]),
  typicalBedtime: z.string().regex(/^\d{2}:\d{2}$/).default('23:00'),
  typicalWakeTime: z.string().regex(/^\d{2}:\d{2}$/).default('07:00'),
  sleepGoalHours: z.number().min(4).max(14).default(8),
  trainingFrequencyPerWeek: z.number().int().min(0).max(14).default(3),
  recoveryPreferences: z.array(z.string().trim().max(60)).default([]),
});

router.post(
  '/complete',
  validateBody(completeSchema),
  asyncHandler(async (req, res) => {
    const data = req.validatedBody;
    const calc = calculateNutritionTargets({
      weightKg: data.currentWeightKg,
      heightCm: data.heightCm,
      age: data.age,
      gender: data.gender,
      activityLevel: data.activityLevel,
      goalType: data.goalType,
      pacePreference: data.pacePreference,
      healthFlags: data.healthFlags,
      customMacros: data.customMacros || null,
    });

    const user = await User.findByIdAndUpdate(
      req.userId,
      {
        $set: {
          fullName: data.fullName,
          onboardingCompleted: true,
          onboardingStep: 7,
        },
      },
      { new: true }
    );

    const profile = await FitnessProfile.findOneAndUpdate(
      { userId: req.userId },
      {
        $set: {
          userId: req.userId,
          fullName: data.fullName,
          age: data.age,
          dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
          gender: data.gender,
          heightCm: data.heightCm,
          currentWeightKg: data.currentWeightKg,
          activityLevel: data.activityLevel,
          estimatedBmr: calc.bmr,
          estimatedTdee: calc.tdee,
          activityFactor: calc.activityFactor,
          bmrFormulaUsed: calc.formulaUsed,
          healthFlags: data.healthFlags,
          preferredActivities: data.preferredActivities,
          weeklyRoutine: data.weeklyRoutine,
          typicalBedtime: data.typicalBedtime,
          typicalWakeTime: data.typicalWakeTime,
          sleepGoalHours: data.sleepGoalHours,
          trainingFrequencyPerWeek: data.trainingFrequencyPerWeek,
          recoveryPreferences: data.recoveryPreferences,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    const goal = await FitnessGoal.findOneAndUpdate(
      { userId: req.userId },
      {
        $set: {
          userId: req.userId,
          goalType: calc.eligibility.effectiveGoalType,
          requestedGoalType: data.goalType,
          targetWeightKg: calc.eligibility.restrictedAutoWeightLoss && data.goalType === 'lose_weight'
            ? null
            : data.targetWeightKg ?? null,
          desiredTimelineWeeks: data.desiredTimelineWeeks ?? null,
          fitnessExperience: data.fitnessExperience,
          primaryFocus: data.primaryFocus || '',
          pacePreference: data.pacePreference,
          eligibilityNotices: calc.eligibility.notices,
          wasAdjustedForSafety: calc.eligibility.wasAdjustedForSafety,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    const nutritionTarget = await NutritionTarget.findOneAndUpdate(
      { userId: req.userId },
      {
        $set: {
          userId: req.userId,
          dailyCalories: calc.dailyCalories,
          proteinGrams: calc.proteinGrams,
          carbsGrams: calc.carbsGrams,
          fatGrams: calc.fatGrams,
          fibreGrams: calc.fibreGrams,
          waterMl: calc.waterMl,
          isCustomized: Boolean(data.customMacros),
          estimatedBmr: calc.bmr,
          estimatedTdee: calc.tdee,
          calculationNote: calc.explanation,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    // Record baseline body measurement if none exists yet
    const existingMeasurements = await BodyMeasurement.countDocuments({ userId: req.userId });
    if (existingMeasurements === 0) {
      await BodyMeasurement.create({
        userId: req.userId,
        date: toDateKey(),
        weightKg: data.currentWeightKg,
        heightCm: data.heightCm,
        notes: 'Initial baseline recorded during onboarding.',
      });
    }

    res.json({
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        onboardingCompleted: user.onboardingCompleted,
        onboardingStep: user.onboardingStep,
        isDemo: user.isDemo,
        preferences: user.preferences,
      },
      profile,
      goal,
      nutritionTarget,
      calculation: calc,
    });
  })
);

export default router;
