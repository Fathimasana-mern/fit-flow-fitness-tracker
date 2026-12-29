import mongoose from 'mongoose';

const routineExerciseSchema = new mongoose.Schema(
  {
    exerciseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exercise', default: null },
    exerciseName: { type: String, required: true, trim: true },
    category: { type: String, default: 'Full Body' },
    targetSets: { type: Number, default: 3, min: 1, max: 30 },
    targetReps: { type: String, default: '10', trim: true },
    targetWeightKg: { type: Number, default: 0, min: 0 },
    restSeconds: { type: Number, default: 90, min: 0, max: 600 },
    notes: { type: String, default: '', maxlength: 240 },
  },
  { _id: true }
);

const workoutSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', maxlength: 400 },
    scheduledDays: {
      type: [String],
      default: [],
      enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    },
    estimatedDurationMin: { type: Number, default: 45, min: 5, max: 300 },
    exercises: { type: [routineExerciseSchema], default: [] },
  },
  { timestamps: true }
);

export const Workout = mongoose.model('Workout', workoutSchema);
