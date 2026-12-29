import mongoose from 'mongoose';

const fitnessProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    fullName: { type: String, trim: true, maxlength: 120 },
    age: { type: Number, min: 13, max: 110, required: true },
    dateOfBirth: { type: Date, default: null },
    gender: {
      type: String,
      enum: ['male', 'female', 'non_binary', 'prefer_not_to_say'],
      default: 'prefer_not_to_say',
    },
    heightCm: { type: Number, min: 90, max: 250, required: true },
    currentWeightKg: { type: Number, min: 25, max: 350, required: true },
    activityLevel: {
      type: String,
      enum: ['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extremely_active'],
      default: 'moderately_active',
    },
    estimatedBmr: { type: Number, default: 0 },
    estimatedTdee: { type: Number, default: 0 },
    activityFactor: { type: Number, default: 1.55 },
    bmrFormulaUsed: { type: String, default: 'mifflin_midpoint' },
    healthFlags: {
      type: [String],
      default: [],
      enum: [
        'pregnant_or_breastfeeding',
        'eating_disorder_history',
        'chronic_metabolic_condition',
        'medical_dietary_supervision',
        'recovering_from_illness_or_surgery',
      ],
    },
    preferredActivities: { type: [String], default: [] },
    weeklyRoutine: {
      type: [
        {
          day: {
            type: String,
            enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          },
          activities: [String],
          focus: String,
        },
      ],
      default: [],
    },
    typicalBedtime: { type: String, default: '23:00' },
    typicalWakeTime: { type: String, default: '07:00' },
    sleepGoalHours: { type: Number, min: 4, max: 14, default: 8 },
    trainingFrequencyPerWeek: { type: Number, min: 0, max: 14, default: 3 },
    recoveryPreferences: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const FitnessProfile = mongoose.model('FitnessProfile', fitnessProfileSchema);
