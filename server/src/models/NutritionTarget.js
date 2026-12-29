import mongoose from 'mongoose';

const nutritionTargetSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    dailyCalories: { type: Number, required: true, min: 800, max: 8000 },
    proteinGrams: { type: Number, required: true, min: 20, max: 600 },
    carbsGrams: { type: Number, required: true, min: 0, max: 1200 },
    fatGrams: { type: Number, required: true, min: 15, max: 400 },
    fibreGrams: { type: Number, required: true, min: 5, max: 120 },
    waterMl: { type: Number, required: true, min: 500, max: 10000 },
    isCustomized: { type: Boolean, default: false },
    estimatedBmr: { type: Number, default: 0 },
    estimatedTdee: { type: Number, default: 0 },
    calculationNote: { type: String, default: '' },
  },
  { timestamps: true }
);

export const NutritionTarget = mongoose.model('NutritionTarget', nutritionTargetSchema);
