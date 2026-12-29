# FitFlow — Fitness, Nutrition & Lifestyle Wellness Platform

FitFlow is a full-stack **MERN** web application (MongoDB, Express.js, React.js, Node.js, Tailwind CSS, Recharts, Lucide React) styled with a warm **Butternut (`#FFA175`), Deep Cherry (`#5C0702`), Cream (`#FFF4EC`), Soft Peach (`#FFD0B8`), Dark Brown (`#3A0805`), and White (`#FFFFFF`)** dashboard palette.

## Features

- **Authentication & Security**: Registration, login, bcrypt password hashing, JWT auth, protected routes, Zod input validation, rate limiting, Helmet security headers, and strict user-scoped data access.
- **7-Step Guided Onboarding**:
  1. Personal Info + optional health & safety screening
  2. Activity Level selection (`1.2` – `1.9` multipliers)
  3. Maintenance Calorie Estimate using the **Mifflin-St Jeor equation** (clearly labeled as an estimate, not a measured metabolic value)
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
├── client/          # React 19 + Vite + Tailwind CSS v4 + Recharts + Lucide (Vercel)
├── server/          # Node.js + Express 5 + Mongoose 8 + JWT + Zod + Multer (Render)
├── package.json     # Root convenience scripts
├── .gitignore
└── README.md
```

---

## Local Development

1. **Install dependencies**:
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```

2. **Create environment files from the templates** (never commit `.env` files):
   - Copy `server/.env.example` to `server/.env` and fill in `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL=http://localhost:5173`.
   - Copy `client/.env.example` to `client/.env` (or keep default `/api` proxy).

3. **Start MongoDB** (if not already running as a service):
   ```bash
   mongod --dbpath ./data/db
   ```

4. **Seed reference catalogs** (USDA foods + exercises are also auto-seeded on first server startup):
   ```bash
   npm --prefix server run seed
   ```
   To optionally seed a sample demo account locally, pass your own password via env var:
   ```bash
   # PowerShell
   $env:DEMO_PASSWORD="your-chosen-local-password"; npm --prefix server run seed -- --demo
   ```
   Regular accounts always start completely empty with zero fabricated records.

5. **Run the servers**:
   ```bash
   npm run dev:server   # Express API on http://localhost:5000
   npm run dev:client   # Vite dev server on http://localhost:5173
   ```

6. **Verify health & unit tests**:
   - Visit `http://localhost:5000/api/health`
   - Run `npm --prefix server test`

---

## Production Deployment Guide

Deploy in this order: **MongoDB Atlas → Render (Backend) → Vercel (Frontend) → update `CLIENT_URL` on Render**.

### 1. Database — MongoDB Atlas

1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/atlas) and create a new **M0 Free** cluster.
2. Under **Database Access**, create a database user with a strong password (copy it safely — do not commit it to Git).
3. Under **Network Access**, add `0.0.0.0/0` (Allow access from anywhere) so Render's dynamic IPs can connect.
4. Click **Connect → Drivers** on your cluster and copy the connection string.
5. Add the database name `fitflow` before the `?` query string:
   ```text
   mongodb+srv://<USERNAME>:<PASSWORD>@<CLUSTER_HOST>/fitflow?retryWrites=true&w=majority
   ```
   *(Replace `<USERNAME>`, `<PASSWORD>`, and `<CLUSTER_HOST>` with your real Atlas values. URL-encode special characters in passwords if needed.)*

### 2. Backend — Render (Web Service)

1. Push your repository to GitHub (make sure `client/` and `server/` files are both present — no `.env` files!).
2. Go to [Render](https://render.com) → **New +** → **Web Service** → select your GitHub repository (`fit-flow-fitness-tracker`).
3. Use these settings:
   - **Runtime:** Node
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Add these **Environment Variables** in Render (no real secrets in code!):

   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGODB_URI` | Your MongoDB Atlas connection string from Step 1 |
   | `JWT_SECRET` | A strong random 32+ character string (you can generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
   | `JWT_EXPIRES_IN` | `7d` |
   | `CLIENT_URL` | Your deployed Vercel frontend URL (add/update this right after Step 3; no trailing slash, comma-separate multiple URLs if needed) |

   *(Do NOT hard-code `PORT` — Render automatically injects `PORT` and the server listens on `process.env.PORT` bound to `0.0.0.0`.)*

5. Click **Create Web Service** and wait for deployment to finish.
6. Verify your backend by opening:
   ```text
   https://<your-render-service>.onrender.com/api/health
   ```
   You should see:
   ```json
   { "status": "ok", "message": "FitFlow API is running", "service": "fitflow-api", "timestamp": "..." }
   ```
   *(Note: On Render's free tier, local disk files in `server/uploads/` are ephemeral and reset on redeploys/restarts. For persistent progress photos later, connect cloud object storage such as Cloudinary or S3.)*

### 3. Frontend — Vercel

1. Go to [Vercel](https://vercel.com) → **Add New…** → **Project** → import your GitHub repository (`fit-flow-fitness-tracker`).
2. Use these settings:
   - **Framework Preset:** Vite
   - **Root Directory:** `client`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   *(SPA routing fallback is already configured in `client/vercel.json` so refreshing `/dashboard`, `/food-diary`, etc. will not return 404.)*
3. Add this **Environment Variable** in Vercel:

   | Key | Value |
   |---|---|
   | `VITE_API_URL` | `https://<your-render-service>.onrender.com` *(no trailing slash; both with and without `/api` work automatically)* |

4. Click **Deploy**.
5. Once deployed, copy your live Vercel URL (e.g., `https://fitflow-xyz.vercel.app`) and go back to **Render → Environment → `CLIENT_URL`**, paste it in (no trailing slash), and save so Render restarts with the exact CORS origin allowed.
