import mongoose from 'mongoose';

const menstrualCycleLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    startDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
    endDate: { type: String, default: null },
    cycleLengthDays: { type: Number, default: null, min: 15, max: 90 },
    flowIntensity: {
      type: String,
      enum: ['light', 'moderate', 'heavy', 'spotting', 'unspecified'],
      default: 'unspecified',
    },
    symptoms: { type: [String], default: [] },
    mood: { type: String, default: '', maxlength: 80 },
    energyLevel: { type: Number, min: 1, max: 5, default: 3 },
    notes: { type: String, default: '', maxlength: 600 },
  },
  { timestamps: true }
);

menstrualCycleLogSchema.index({ userId: 1, startDate: -1 });

export const MenstrualCycleLog = mongoose.model('MenstrualCycleLog', menstrualCycleLogSchema);
