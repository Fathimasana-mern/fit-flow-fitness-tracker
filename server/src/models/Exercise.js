import mongoose from 'mongoose';

export const EXERCISE_CATEGORIES = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs',
  'Glutes',
  'Abs',
  'Full Body',
  'Cardio',
];

const exerciseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120, index: true },
    category: { type: String, enum: EXERCISE_CATEGORIES, required: true, index: true },
    equipment: { type: String, default: 'Bodyweight', trim: true, maxlength: 80 },
    muscleGroups: { type: [String], default: [] },
    instructions: { type: String, default: '', maxlength: 600 },
    isCardio: { type: Boolean, default: false },
    isPublic: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export const Exercise = mongoose.model('Exercise', exerciseSchema);
