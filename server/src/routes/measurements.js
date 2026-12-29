import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { BodyMeasurement, FitnessProfile } from '../models/index.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { toDateKey } from '../utils/date.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
    cb(null, `${String(req.userId)}-${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Only JPG, PNG, and WebP images are supported.', 400));
    }
  },
});

const router = express.Router();
router.use(requireAuth);

const optNum = (min, max) => z.number().min(min).max(max).nullable().optional();

const measurementSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  weightKg: optNum(25, 350),
  heightCm: optNum(90, 250),
  waistCm: optNum(30, 250),
  hipCm: optNum(40, 250),
  chestCm: optNum(40, 250),
  armsCm: optNum(12, 100),
  thighsCm: optNum(25, 150),
  bodyFatPercent: optNum(2, 70),
  notes: z.string().trim().max(500).default(''),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const records = await BodyMeasurement.find({ userId: req.userId }).sort({ date: -1, createdAt: -1 }).limit(200);
    const latest = records[0] || null;
    const oldest = records[records.length - 1] || null;

    const delta = (key) => {
      const a = records.find((r) => r[key] != null)?.[key];
      const b = [...records].reverse().find((r) => r[key] != null)?.[key];
      if (a == null || b == null || records.length < 2) return null;
      return Math.round((a - b) * 10) / 10;
    };

    res.json({
      records,
      comparison: {
        latest,
        baseline: oldest,
        deltas: {
          weightKg: delta('weightKg'),
          waistCm: delta('waistCm'),
          hipCm: delta('hipCm'),
          chestCm: delta('chestCm'),
          armsCm: delta('armsCm'),
          thighsCm: delta('thighsCm'),
          bodyFatPercent: delta('bodyFatPercent'),
        },
      },
    });
  })
);

router.post(
  '/',
  validateBody(measurementSchema),
  asyncHandler(async (req, res) => {
    const body = req.validatedBody;
    const record = await BodyMeasurement.create({
      ...body,
      date: body.date || toDateKey(),
      userId: req.userId,
    });

    // Keep FitnessProfile's current weight updated when a new weight entry is logged
    if (body.weightKg != null) {
      await FitnessProfile.findOneAndUpdate(
        { userId: req.userId },
        { $set: { currentWeightKg: body.weightKg } }
      );
    }

    res.status(201).json({ record });
  })
);

router.put(
  '/:id',
  validateBody(measurementSchema.partial()),
  asyncHandler(async (req, res) => {
    const record = await BodyMeasurement.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: req.validatedBody },
      { new: true, runValidators: true }
    );
    if (!record) throw new AppError('Measurement record not found.', 404);
    res.json({ record });
  })
);

router.post(
  '/:id/photos',
  upload.single('photo'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError('Please choose an image file to upload.', 400);
    const record = await BodyMeasurement.findOne({ _id: req.params.id, userId: req.userId });
    if (!record) {
      fs.unlink(req.file.path, () => {});
      throw new AppError('Measurement record not found.', 404);
    }
    const url = `/uploads/${req.file.filename}`;
    record.photoUrls.push(url);
    await record.save();
    res.status(201).json({ url, record });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const record = await BodyMeasurement.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!record) throw new AppError('Measurement record not found.', 404);
    res.json({ deleted: true, id: record._id });
  })
);

export default router;
