import mongoose from 'mongoose';

const foodSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160, index: true },
    brand: { type: String, trim: true, maxlength: 100, default: '' },
    category: {
      type: String,
      trim: true,
      default: 'General',
    },
    state: {
      type: String,
      enum: ['raw', 'cooked', 'packaged', 'prepared'],
      default: 'cooked',
    },
    servingSizeGrams: { type: Number, default: 100, min: 1, max: 5000 },
    servingLabel: { type: String, default: '100 g', trim: true, maxlength: 60 },
    // All nutrition values are stored per 100g for reliable scaling
    nutritionPer100g: {
      calories: { type: Number, required: true, min: 0 },
      protein: { type: Number, required: true, min: 0 },
      carbs: { type: Number, required: true, min: 0 },
      fat: { type: Number, required: true, min: 0 },
      fibre: { type: Number, default: 0, min: 0 },
    },
    // Provenance tracking — never pretend custom entries are verified lab values
    sourceType: {
      type: String,
      enum: ['reference_catalog', 'user_custom', 'external_api'],
      default: 'user_custom',
    },
    dataSource: {
      type: String,
      default: 'User-entered manual estimate',
      trim: true,
    },
    referenceId: { type: String, default: null },
    isPublic: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  },
  { timestamps: true }
);

foodSchema.index({ name: 'text', brand: 'text', category: 'text' });

export const Food = mongoose.model('Food', foodSchema);
