import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
    activityType: {
      type: String,
      enum: ['steps', 'walking', 'running', 'cycling', 'swimming', 'cardio', 'sports', 'yoga', 'other'],
      required: true,
    },
    activityName: { type: String, required: true, trim: true, maxlength: 120 },
    durationMin: { type: Number, default: 0, min: 0, max: 1440 },
    distanceKm: { type: Number, default: 0, min: 0, max: 500 },
    steps: { type: Number, default: 0, min: 0, max: 150000 },
    estimatedCaloriesBurned: { type: Number, default: 0, min: 0, max: 10000 },
    isCardio: { type: Boolean, default: false },
    notes: { type: String, default: '', maxlength: 400 },
  },
  { timestamps: true }
);

activityLogSchema.index({ userId: 1, date: 1 });

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
