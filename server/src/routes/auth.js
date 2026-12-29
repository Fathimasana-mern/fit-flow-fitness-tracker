import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import {
  User,
  FitnessProfile,
  FitnessGoal,
  NutritionTarget,
  Habit,
} from '../models/index.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = express.Router();

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name').max(120),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Please enter your password'),
});

function serializeUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    onboardingCompleted: user.onboardingCompleted,
    onboardingStep: user.onboardingStep,
    isDemo: user.isDemo,
    preferences: user.preferences,
    createdAt: user.createdAt,
  };
}

router.post(
  '/register',
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const { fullName, email, password } = req.validatedBody;
    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      fullName,
      email,
      passwordHash,
      onboardingCompleted: false,
      onboardingStep: 1,
    });

    // Seed gentle starter habits for new accounts? Better keep clean so user creates their own, or provide quick suggestions in UI.
    const token = signToken(user._id);
    res.status(201).json({
      token,
      user: serializeUser(user),
    });
  })
);

router.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.validatedBody;
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = signToken(user._id);
    res.json({
      token,
      user: serializeUser(user),
    });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const [profile, goal, nutritionTarget, habitCount] = await Promise.all([
      FitnessProfile.findOne({ userId: req.userId }),
      FitnessGoal.findOne({ userId: req.userId }),
      NutritionTarget.findOne({ userId: req.userId }),
      Habit.countDocuments({ userId: req.userId, archived: false }),
    ]);

    res.json({
      user: serializeUser(req.user),
      profile,
      goal,
      nutritionTarget,
      habitCount,
    });
  })
);

router.patch(
  '/preferences',
  requireAuth,
  validateBody(
    z.object({
      unitSystem: z.enum(['metric', 'imperial']).optional(),
      enableMenstrualTracker: z.boolean().optional(),
      weekStartsOn: z.union([z.literal(0), z.literal(1)]).optional(),
      dailyStepGoal: z.number().int().min(1000).max(50000).optional(),
      fullName: z.string().trim().min(2).max(120).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const { fullName, ...prefUpdates } = req.validatedBody;
    const update = {};
    if (fullName) update.fullName = fullName;
    for (const [key, val] of Object.entries(prefUpdates)) {
      if (val !== undefined) update[`preferences.${key}`] = val;
    }

    const user = await User.findByIdAndUpdate(req.userId, { $set: update }, { new: true });
    res.json({ user: serializeUser(user) });
  })
);

router.post(
  '/change-password',
  requireAuth,
  validateBody(
    z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
    })
  ),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.userId).select('+passwordHash');
    const match = await bcrypt.compare(req.validatedBody.currentPassword, user.passwordHash);
    if (!match) {
      throw new AppError('Current password is incorrect.', 400);
    }
    user.passwordHash = await bcrypt.hash(req.validatedBody.newPassword, 12);
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  })
);

export default router;
