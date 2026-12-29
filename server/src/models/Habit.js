import mongoose from 'mongoose';

const habitSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, default: 'Wellness', trim: true, maxlength: 40 },
    targetDaysPerWeek: { type: Number, default: 7, min: 1, max: 7 },
    color: { type: String, default: '#FFA175' },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Habit = mongoose.model('Habit', habitSchema);
