import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { AppError } from './utils/errors.js';

import authRoutes from './routes/auth.js';
import onboardingRoutes from './routes/onboarding.js';
import profileRoutes from './routes/profile.js';
import dashboardRoutes from './routes/dashboard.js';
import foodRoutes from './routes/foods.js';
import foodLogRoutes from './routes/foodLogs.js';
import waterLogRoutes from './routes/waterLogs.js';
import exerciseRoutes from './routes/exercises.js';
import workoutRoutes from './routes/workouts.js';
import workoutLogRoutes from './routes/workoutLogs.js';
import activityRoutes from './routes/activities.js';
import sleepRoutes from './routes/sleep.js';
import recoveryRoutes from './routes/recovery.js';
import measurementRoutes from './routes/measurements.js';
import habitRoutes from './routes/habits.js';
import cycleRoutes from './routes/cycle.js';
import analyticsRoutes from './routes/analytics.js';
import calendarRoutes from './routes/calendar.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  // Render runs behind a reverse proxy; trust the first hop for accurate rate-limit IPs.
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const localDevOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

  app.use(
    cors({
      origin(origin, callback) {
        // Allow requests with no Origin header (e.g., health checks, curl, server-to-server)
        if (!origin) return callback(null, true);
        const normalized = origin.trim().replace(/\/+$/, '');
        if (
          env.clientOrigins.includes(normalized) ||
          (!env.isProduction && localDevOriginPattern.test(normalized))
        ) {
          return callback(null, true);
        }
        return callback(new AppError(`CORS blocked for origin: ${origin}`, 403));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please try again shortly.' },
  });

  app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      message: 'FitFlow API is running',
      service: 'fitflow-api',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/onboarding', onboardingRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/foods', foodRoutes);
  app.use('/api/food-logs', foodLogRoutes);
  app.use('/api/water-logs', waterLogRoutes);
  app.use('/api/exercises', exerciseRoutes);
  app.use('/api/workouts', workoutRoutes);
  app.use('/api/workout-logs', workoutLogRoutes);
  app.use('/api/activities', activityRoutes);
  app.use('/api/sleep', sleepRoutes);
  app.use('/api/recovery', recoveryRoutes);
  app.use('/api/measurements', measurementRoutes);
  app.use('/api/habits', habitRoutes);
  app.use('/api/cycle', cycleRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/calendar', calendarRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
