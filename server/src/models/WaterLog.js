import mongoose from 'mongoose';

const waterLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
    amountMl: { type: Number, required: true, min: 1, max: 5000 },
    note: { type: String, maxlength: 120, default: '' },
  },
  { timestamps: true }
);

waterLogSchema.index({ userId: 1, date: 1 });

export const WaterLog = mongoose.model('WaterLog', waterLogSchema);
