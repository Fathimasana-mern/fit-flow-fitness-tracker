# FitFlow — Fitness, Nutrition & Lifestyle Wellness Platform

FitFlow is a full-stack **MERN** web application (MongoDB, Express.js, React.js, Node.js, Tailwind CSS, Recharts, Lucide React) styled with a warm **Butternut (`#FFA175`), Deep Cherry (`#5C0702`), Cream (`#FFF4EC`), Soft Peach (`#FFD0B8`), Dark Brown (`#3A0805`), and White (`#FFFFFF`)** dashboard palette.

## Features

- **Authentication & Security**: Registration, login, bcrypt password hashing, JWT auth, protected routes, Zod input validation, rate limiting, Helmet security headers, and strict user-scoped data access.
- **7-Step Guided Onboarding**:
  1. Personal Info + optional health & safety screening
  2. Activity Level selection (`1.2` – `1.9` multipliers)
  3. Maintenance Calorie Estimate using the **Mifflin-St Jeor equation** (clearly labeled as an estimate, not measured metabolic value)
  4. Fitness Goals with age & health contraindication checks (never prescribes automatic weight-loss deficits to minors or users with relevant health flags)
  5. Personalized Nutrition Targets with editable macros guaranteeing `Calories = (Protein × 4) + (Carbohydrates × 4) + (Fat × 9)`
  6. Activity Setup & weekly routine sketch
  7. Sleep & Recovery preferences
- **Main Dashboard**: Daily summary, nutrition progress bars, activity summary, sleep & recovery summary, and 6 weekly Recharts trends (weight, calories, protein, workout minutes, sleep duration, daily steps).
- **Nutrition & Food Diary**: Searchable catalog seeded with **USDA FoodData Central (SR Legacy)** reference values, custom food creation (explicitly tagged as manual estimates), grams/servings input, raw/cooked/prepared/packaged states, meal grouping, edit/delete, and daily hydration tracking.
- **Workout Tracker**: Exercise library across all 10 categories (Chest, Back, Shoulders, Biceps, Triceps, Legs, Glutes, Abs, Full Body, Cardio), reusable routines, weekly workout calendar, sets/reps/weight/rest logger, personal records (estimated 1RM), and progressive overload chart.
- **Activity Tracker**: Steps, walking, running, cycling, swimming, cardio, sports, yoga, and other activities. Estimated activity calories are shown for reference only and are **not** double-counted into nutrition targets.
- **Sleep & Recovery Trackers**: Bedtime/wake-up auto-duration calculation, sleep quality, night awakenings, weekly/monthly charts, subjective recovery journal with non-medical pattern observations.
- **Body Measurements**: Weight, height, waist, hip, chest, arms, thighs, optional body fat %, comparison deltas, weight trend chart, and progress photo uploads.
- **Habits & Streaks**: Custom habits, quick presets, daily checklists, and automatic streak calculation.
- **Optional Private Menstrual Cycle Tracker**: Disabled by default, toggled in Settings, kept strictly private and separate from general dashboard sharing with zero medical predictions.
- **Progress & Analytics + Monthly Calendar**: Daily/7d/30d/90d interactive Recharts views and date-selectable monthly history.

## Project Structure

```
Fit-Flow/
├── client/          # React 19 + Vite + Tailwind CSS v4 + Recharts + Lucide
└── server/          # Node.js + Express 5 + Mongoose 8 + JWT + Zod + Multer
```

## Getting Started

1. **Install dependencies** (already installed if set up in workspace):
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```

2. **Configure environment variables**:
   - Copy `server/.env.example` to `server/.env` and set a strong `JWT_SECRET` and `MONGODB_URI`.
   - (Optional) Copy `client/.env.example` to `client/.env`.

3. **Ensure MongoDB is running**:
   ```bash
   # If MongoDB service is not already running:
   mongod --dbpath ./data/db
   ```

4. **Seed reference catalogs (and optional explicit Demo Mode account)**:
   ```bash
   npm --prefix server run seed            # Seeds USDA reference foods + exercises only
   npm --prefix server run seed -- --demo # Also seeds demo@fitflow.app / DemoPass123!
   ```
   > Regular accounts always start completely empty with zero fabricated records.

5. **Run the app**:
   ```bash
   npm run dev:server   # Starts Express API on http://localhost:5000
   npm run dev:client   # Starts Vite dev server on http://localhost:5173
   ```

6. **Run unit tests**:
   ```bash
   npm --prefix server test
   ```
