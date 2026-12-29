import mongoose from 'mongoose';

const foodLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
    mealType: {
      type: String,
      enum: ['breakfast', 'lunch', 'dinner', 'snacks'],
      required: true,
    },
    foodId: { type: mongoose.Schema.Types.ObjectId, ref: 'Food', default: null },
    foodName: { type: String, required: true, trim: true, maxlength: 160 },
    preparationState: {
      type: String,
      enum: ['raw', 'cooked', 'packaged', 'prepared'],
      default: 'cooked',
    },
    inputMode: {
      type: String,
      enum: ['grams', 'servings'],
      default: 'grams',
    },
    quantity: { type: Number, required: true, min: 0.1, max: 5000 },
    servingSizeGrams: { type: Number, default: 100, min: 1 },
    servingLabel: { type: String, default: '100 g' },
    gramsConsumed: { type: Number, required: true, min: 0.1 },
    totals: {
      calories: { type: Number, required: true, min: 0 },
      protein: { type: Number, required: true, min: 0 },
      carbs: { type: Number, required: true, min: 0 },
      fat: { type: Number, required: true, min: 0 },
      fibre: { type: Number, default: 0, min: 0 },
    },
    sourceType: {
      type: String,
      enum: ['reference_catalog', 'user_custom', 'external_api'],
      default: 'user_custom',
    },
    dataSource: { type: String, default: 'Manual estimate' },
    notes: { type: String, maxlength: 400, default: '' },
  },
  { timestamps: true }
);

foodLogSchema.index({ userId: 1, date: 1 });

export const FoodLog = mongoose.model('FoodLog', foodLogSchema);
