import mongoose from 'mongoose';

const fitnessGoalSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    goalType: {
      type: String,
      enum: ['lose_weight', 'gain_weight', 'build_muscle', 'maintain_weight', 'improve_fitness'],
      default: 'maintain_weight',
      required: true,
    },
    requestedGoalType: {
      type: String,
      enum: ['lose_weight', 'gain_weight', 'build_muscle', 'maintain_weight', 'improve_fitness'],
      default: 'maintain_weight',
    },
    targetWeightKg: { type: Number, min: 25, max: 350, default: null },
    desiredTimelineWeeks: { type: Number, min: 2, max: 156, default: null },
    fitnessExperience: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner',
    },
    primaryFocus: { type: String, trim: true, maxlength: 200, default: '' },
    pacePreference: {
      type: String,
      enum: ['gentle', 'moderate'],
      default: 'moderate',
    },
    eligibilityNotices: { type: [String], default: [] },
    wasAdjustedForSafety: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const FitnessGoal = mongoose.model('FitnessGoal', fitnessGoalSchema);
