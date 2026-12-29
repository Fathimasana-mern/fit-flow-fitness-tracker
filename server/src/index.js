import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { Food, Exercise } from './models/index.js';
import { REFERENCE_FOODS, REFERENCE_EXERCISES } from './data/seedCatalog.js';

async function ensureCatalogSeeded() {
  const [foodCount, exerciseCount] = await Promise.all([
    Food.countDocuments({ isPublic: true }),
    Exercise.countDocuments({ isPublic: true }),
  ]);

  if (foodCount === 0) {
    await Food.insertMany(REFERENCE_FOODS);
    console.log(`Seeded ${REFERENCE_FOODS.length} USDA reference foods.`);
  }
  if (exerciseCount === 0) {
    await Exercise.insertMany(REFERENCE_EXERCISES);
    console.log(`Seeded ${REFERENCE_EXERCISES.length} reference exercises.`);
  }
}

async function start() {
  await connectDB();
  console.log('Connected to MongoDB.');
  await ensureCatalogSeeded();

  const app = createApp();
  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(
      env.isProduction
        ? `FitFlow API listening on port ${env.port} (production)`
        : `FitFlow API listening on http://localhost:${env.port}`
    );
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB().catch(() => {});
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((err) => {
  console.error('Failed to start FitFlow server:', err.message);
  process.exit(1);
});
