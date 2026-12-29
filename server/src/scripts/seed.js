import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import {
  User,
  FitnessProfile,
  FitnessGoal,
  NutritionTarget,
  Food,
  FoodLog,
  WaterLog,
  Exercise,
  Workout,
  WorkoutLog,
  ActivityLog,
  SleepLog,
  RecoveryLog,
  BodyMeasurement,
  Habit,
  HabitLog,
} from '../models/index.js';
import { REFERENCE_FOODS, REFERENCE_EXERCISES } from '../data/seedCatalog.js';
import { calculateNutritionTargets } from '../utils/nutritionCalc.js';
import { toDateKey, addDays } from '../utils/date.js';

const DEMO_EMAIL = process.env.DEMO_EMAIL || 'demo@fitflow.app';
const DEMO_PASS = process.env.DEMO_PASSWORD || '';

async function seedCatalog() {
  for (const food of REFERENCE_FOODS) {
    await Food.findOneAndUpdate(
      { name: food.name, isPublic: true },
      { $setOnInsert: food },
      { upsert: true }
    );
  }
  for (const ex of REFERENCE_EXERCISES) {
    await Exercise.findOneAndUpdate(
      { name: ex.name, isPublic: true },
      { $setOnInsert: ex },
      { upsert: true }
    );
  }
  console.log('Reference food & exercise catalogs ready.');
}

async function seedDemoUser() {
  if (!DEMO_PASS) {
    throw new Error(
      'DEMO_PASSWORD environment variable is required to seed the demo account. Set DEMO_PASSWORD in your environment before running with --demo.'
    );
  }
  let user = await User.findOne({ email: DEMO_EMAIL });
  if (user) {
    console.log(`Demo account already exists (${DEMO_EMAIL}). Skipping duplicate demo seed.`);
    return;
  }

  const passwordHash = await bcrypt.hash(DEMO_PASS, 12);
  user = await User.create({
    fullName: 'Maya Patel (Demo)',
    email: DEMO_EMAIL,
    passwordHash,
    onboardingCompleted: true,
    onboardingStep: 7,
    isDemo: true,
    preferences: { unitSystem: 'metric', enableMenstrualTracker: false, dailyStepGoal: 8500 },
  });

  const calc = calculateNutritionTargets({
    weightKg: 64.5,
    heightCm: 166,
    age: 29,
    gender: 'female',
    activityLevel: 'moderately_active',
    goalType: 'improve_fitness',
  });

  await FitnessProfile.create({
    userId: user._id,
    fullName: user.fullName,
    age: 29,
    gender: 'female',
    heightCm: 166,
    currentWeightKg: 64.5,
    activityLevel: 'moderately_active',
    estimatedBmr: calc.bmr,
    estimatedTdee: calc.tdee,
    activityFactor: calc.activityFactor,
    bmrFormulaUsed: calc.formulaUsed,
    preferredActivities: ['Gym / Strength Training', 'Walking', 'Yoga'],
    typicalBedtime: '22:45',
    typicalWakeTime: '06:45',
    sleepGoalHours: 8,
    trainingFrequencyPerWeek: 4,
    recoveryPreferences: ['Stretching', 'Walks', 'Early sleep'],
  });

  await FitnessGoal.create({
    userId: user._id,
    goalType: 'improve_fitness',
    requestedGoalType: 'improve_fitness',
    targetWeightKg: 64,
    desiredTimelineWeeks: 12,
    fitnessExperience: 'intermediate',
    primaryFocus: 'Consistent strength, steady energy, and restorative sleep',
    pacePreference: 'gentle',
  });

  await NutritionTarget.create({
    userId: user._id,
    dailyCalories: calc.dailyCalories,
    proteinGrams: calc.proteinGrams,
    carbsGrams: calc.carbsGrams,
    fatGrams: calc.fatGrams,
    fibreGrams: calc.fibreGrams,
    waterMl: calc.waterMl,
    estimatedBmr: calc.bmr,
    estimatedTdee: calc.tdee,
    calculationNote: calc.explanation,
  });

  const today = toDateKey();
  const sampleFoods = await Food.find({ isPublic: true }).limit(12);
  const byName = (part) => sampleFoods.find((f) => f.name.toLowerCase().includes(part)) || sampleFoods[0];

  const mealsToLog = [
    { food: await Food.findOne({ name: 'Oats, rolled (dry)' }), meal: 'breakfast', grams: 60 },
    { food: await Food.findOne({ name: 'Greek yogurt, plain, nonfat' }), meal: 'breakfast', grams: 170 },
    { food: await Food.findOne({ name: 'Banana, raw' }), meal: 'breakfast', grams: 118 },
    { food: await Food.findOne({ name: 'Chicken breast, skinless, cooked (roasted)' }), meal: 'lunch', grams: 150 },
    { food: await Food.findOne({ name: 'Quinoa, cooked' }), meal: 'lunch', grams: 185 },
    { food: await Food.findOne({ name: 'Broccoli, cooked (boiled)' }), meal: 'lunch', grams: 120 },
    { food: await Food.findOne({ name: 'Almonds, raw' }), meal: 'snacks', grams: 28 },
    { food: await Food.findOne({ name: 'Atlantic salmon, cooked (dry heat)' }), meal: 'dinner', grams: 140 },
    { food: await Food.findOne({ name: 'Sweet potato, baked (cooked)' }), meal: 'dinner', grams: 160 },
  ].filter((x) => x.food);

  for (let d = -6; d <= 0; d++) {
    const date = addDays(today, d);
    const mult = d === 0 ? 0.85 : 0.92 + (Math.abs(d) % 3) * 0.06;

    for (const item of d === 0 ? mealsToLog.slice(0, 7) : mealsToLog) {
      const f = (item.grams * mult) / 100;
      await FoodLog.create({
        userId: user._id,
        date,
        mealType: item.meal,
        foodId: item.food._id,
        foodName: item.food.name,
        preparationState: item.food.state,
        inputMode: 'grams',
        quantity: Math.round(item.grams * mult),
        servingSizeGrams: item.food.servingSizeGrams,
        servingLabel: item.food.servingLabel,
        gramsConsumed: Math.round(item.grams * mult),
        totals: {
          calories: Math.round(item.food.nutritionPer100g.calories * f),
          protein: Math.round(item.food.nutritionPer100g.protein * f * 10) / 10,
          carbs: Math.round(item.food.nutritionPer100g.carbs * f * 10) / 10,
          fat: Math.round(item.food.nutritionPer100g.fat * f * 10) / 10,
          fibre: Math.round(item.food.nutritionPer100g.fibre * f * 10) / 10,
        },
        sourceType: 'reference_catalog',
        dataSource: item.food.dataSource,
      });
    }

    await WaterLog.create({ userId: user._id, date, amountMl: 500, note: 'Morning glass' });
    await WaterLog.create({ userId: user._id, date, amountMl: d === 0 ? 900 : 1650, note: 'Throughout day' });

    await ActivityLog.create({
      userId: user._id,
      date,
      activityType: 'walking',
      activityName: 'Daily brisk walk',
      durationMin: 35 + (Math.abs(d) % 2) * 10,
      distanceKm: 3.1 + (Math.abs(d) % 3) * 0.4,
      steps: 7400 + (Math.abs(d) % 4) * 750,
      estimatedCaloriesBurned: 195 + (Math.abs(d) % 3) * 25,
      isCardio: false,
    });

    await SleepLog.create({
      userId: user._id,
      date,
      bedtime: '22:45',
      wakeTime: d % 2 === 0 ? '06:30' : '06:50',
      durationHours: d % 2 === 0 ? 7.75 : 8.1,
      quality: d % 3 === 0 ? 4 : 5,
      awakenings: d % 3 === 0 ? 1 : 0,
      notes: 'Demo sleep record',
    });

    await RecoveryLog.create({
      userId: user._id,
      date,
      muscleSoreness: d === -2 ? 3 : 2,
      energyLevel: d === -2 ? 3 : 4,
      fatigue: d === -2 ? 3 : 2,
      stress: 2,
      overallFeeling: 4,
      isRestDay: d === -3,
      notes: d === -3 ? 'Easy stretching & rest day (demo)' : 'Feeling steady (demo)',
    });

    if (d % 2 === 0) {
      await BodyMeasurement.create({
        userId: user._id,
        date,
        weightKg: Math.round((65.1 + d * 0.08) * 10) / 10,
        heightCm: 166,
        waistCm: 72.5,
        hipCm: 97,
        notes: 'Demo check-in',
      });
    }
  }

  const workout = await Workout.create({
    userId: user._id,
    name: 'Upper Body Balance',
    description: 'Strength routine for posture and pushing/pulling balance.',
    scheduledDays: ['Mon', 'Thu'],
    estimatedDurationMin: 45,
    exercises: [
      { exerciseName: 'Incline Dumbbell Press', category: 'Chest', targetSets: 3, targetReps: '10', targetWeightKg: 14, restSeconds: 90 },
      { exerciseName: 'Seated Cable Row', category: 'Back', targetSets: 3, targetReps: '12', targetWeightKg: 35, restSeconds: 90 },
      { exerciseName: 'Overhead Dumbbell Press', category: 'Shoulders', targetSets: 3, targetReps: '10', targetWeightKg: 10, restSeconds: 75 },
    ],
  });

  for (const offset of [-5, -3, -1, 0]) {
    await WorkoutLog.create({
      userId: user._id,
      date: addDays(today, offset),
      workoutId: workout._id,
      title: offset === -3 ? 'Lower Body Foundations' : 'Upper Body Balance',
      durationMin: 45,
      totalVolumeKg: 1450 + Math.abs(offset) * 40,
      perceivedEffort: 7,
      exercises: [
        {
          exerciseName: 'Incline Dumbbell Press',
          category: 'Chest',
          sets: [
            { setNumber: 1, reps: 10, weightKg: 14, restSeconds: 90, completed: true },
            { setNumber: 2, reps: 10, weightKg: 14, restSeconds: 90, completed: true },
            { setNumber: 3, reps: 9, weightKg: 14, restSeconds: 90, completed: true },
          ],
        },
        {
          exerciseName: 'Seated Cable Row',
          category: 'Back',
          sets: [
            { setNumber: 1, reps: 12, weightKg: 35, restSeconds: 90, completed: true },
            { setNumber: 2, reps: 12, weightKg: 35, restSeconds: 90, completed: true },
            { setNumber: 3, reps: 12, weightKg: 37.5, restSeconds: 90, completed: true },
          ],
        },
      ],
    });
  }

  const starterHabits = [
    { title: 'Drink 2L water', category: 'Hydration', color: '#FFA175' },
    { title: '10 min stretching', category: 'Mobility', color: '#5C0702' },
    { title: 'Read 20 pages', category: 'Mindfulness', color: '#C85A32' },
    { title: 'Screens off by 10:15 PM', category: 'Sleep', color: '#9A3A20' },
  ];

  for (const h of starterHabits) {
    const habit = await Habit.create({ userId: user._id, ...h });
    for (let d = -5; d <= 0; d++) {
      if (d !== -2 || h.category === 'Hydration') {
        await HabitLog.create({ userId: user._id, habitId: habit._id, date: addDays(today, d), completed: true });
      }
    }
  }

  void byName;
  console.log(`Seeded explicit demo account: ${DEMO_EMAIL}`);
}

async function main() {
  await connectDB();
  await seedCatalog();
  if (process.argv.includes('--demo')) {
    await seedDemoUser();
  }
  await disconnectDB();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
