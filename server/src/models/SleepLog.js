import mongoose from 'mongoose';

const sleepLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true }, // wake-up date
    bedtime: { type: String, required: true, match: /^\d{2}:\d{2}$/ },
    wakeTime: { type: String, required: true, match: /^\d{2}:\d{2}$/ },
    durationHours: { type: Number, required: true, min: 0.25, max: 24 },
    quality: { type: Number, required: true, min: 1, max: 5 },
    awakenings: { type: Number, default: 0, min: 0, max: 30 },
    notes: { type: String, default: '', maxlength: 500 },
  },
  { timestamps: true }
);

sleepLogSchema.index({ userId: 1, date: 1 });

export const SleepLog = mongoose.model('SleepLog', sleepLogSchema);
