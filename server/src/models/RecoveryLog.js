import mongoose from 'mongoose';

const recoveryLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
    muscleSoreness: { type: Number, required: true, min: 1, max: 5 }, // 1 = none, 5 = very sore
    energyLevel: { type: Number, required: true, min: 1, max: 5 }, // 1 = low, 5 = high
    fatigue: { type: Number, required: true, min: 1, max: 5 }, // 1 = fresh, 5 = exhausted
    stress: { type: Number, required: true, min: 1, max: 5 }, // 1 = calm, 5 = very stressed
    overallFeeling: { type: Number, required: true, min: 1, max: 5 }, // 1 = worn out, 5 = refreshed
    isRestDay: { type: Boolean, default: false },
    notes: { type: String, default: '', maxlength: 600 },
  },
  { timestamps: true }
);

recoveryLogSchema.index({ userId: 1, date: 1 }, { unique: true });

export const RecoveryLog = mongoose.model('RecoveryLog', recoveryLogSchema);
