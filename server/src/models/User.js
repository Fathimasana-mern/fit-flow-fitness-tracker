import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    onboardingCompleted: { type: Boolean, default: false },
    onboardingStep: { type: Number, default: 1, min: 1, max: 7 },
    isDemo: { type: Boolean, default: false },
    preferences: {
      unitSystem: { type: String, enum: ['metric', 'imperial'], default: 'metric' },
      enableMenstrualTracker: { type: Boolean, default: false },
      weekStartsOn: { type: Number, enum: [0, 1], default: 1 }, // 1 = Monday
      themeAccent: { type: String, default: 'sage' },
      dailyStepGoal: { type: Number, default: 8000, min: 1000, max: 50000 },
    },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);
