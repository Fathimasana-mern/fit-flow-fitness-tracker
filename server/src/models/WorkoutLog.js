import mongoose from 'mongoose';

const loggedSetSchema = new mongoose.Schema(
  {
    setNumber: { type: Number, required: true, min: 1 },
    reps: { type: Number, default: 0, min: 0 },
    weightKg: { type: Number, default: 0, min: 0 },
    restSeconds: { type: Number, default: 90, min: 0 },
    completed: { type: Boolean, default: true },
  },
  { _id: false }
);

const loggedExerciseSchema = new mongoose.Schema(
  {
    exerciseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exercise', default: null },
    exerciseName: { type: String, required: true, trim: true },
    category: { type: String, default: 'Full Body' },
    sets: { type: [loggedSetSchema], default: [] },
    notes: { type: String, default: '', maxlength: 240 },
  },
  { _id: false }
);

const workoutLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
    workoutId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workout', default: null },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    durationMin: { type: Number, required: true, min: 1, max: 600 },
    totalVolumeKg: { type: Number, default: 0, min: 0 },
    exercises: { type: [loggedExerciseSchema], default: [] },
    perceivedEffort: { type: Number, min: 1, max: 10, default: 6 },
    notes: { type: String, default: '', maxlength: 600 },
  },
  { timestamps: true }
);

workoutLogSchema.index({ userId: 1, date: 1 });

export const WorkoutLog = mongoose.model('WorkoutLog', workoutLogSchema);
