import mongoose from 'mongoose';

const bodyMeasurementSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
    weightKg: { type: Number, default: null, min: 25, max: 350 },
    heightCm: { type: Number, default: null, min: 90, max: 250 },
    waistCm: { type: Number, default: null, min: 30, max: 250 },
    hipCm: { type: Number, default: null, min: 40, max: 250 },
    chestCm: { type: Number, default: null, min: 40, max: 250 },
    armsCm: { type: Number, default: null, min: 12, max: 100 },
    thighsCm: { type: Number, default: null, min: 25, max: 150 },
    bodyFatPercent: { type: Number, default: null, min: 2, max: 70 },
    photoUrls: { type: [String], default: [] },
    notes: { type: String, default: '', maxlength: 500 },
  },
  { timestamps: true }
);

bodyMeasurementSchema.index({ userId: 1, date: 1 });

export const BodyMeasurement = mongoose.model('BodyMeasurement', bodyMeasurementSchema);
