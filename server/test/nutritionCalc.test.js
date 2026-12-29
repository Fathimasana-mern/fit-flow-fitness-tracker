import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBMR,
  calculateTDEE,
  calculateNutritionTargets,
  evaluateGoalEligibility,
} from '../src/utils/nutritionCalc.js';

test('Mifflin-St Jeor BMR calculation matches spec', () => {
  const male = calculateBMR({ weightKg: 80, heightCm: 180, age: 30, gender: 'male' });
  // (10*80) + (6.25*180) - (5*30) + 5 = 800 + 1125 - 150 + 5 = 1780
  assert.equal(male.bmr, 1780);

  const female = calculateBMR({ weightKg: 60, heightCm: 165, age: 28, gender: 'female' });
  // (10*60) + (6.25*165) - (5*28) - 161 = 600 + 1031.25 - 140 - 161 = 1330.25 -> 1330
  assert.equal(female.bmr, 1330);
});

test('TDEE activity factors match spec', () => {
  const { tdee } = calculateTDEE(1600, 'moderately_active');
  assert.equal(tdee, 2480);
});

test('Macro calories are strictly consistent: P*4 + C*4 + F*9 = dailyCalories', () => {
  for (const goalType of ['lose_weight', 'gain_weight', 'build_muscle', 'maintain_weight', 'improve_fitness']) {
    const result = calculateNutritionTargets({
      weightKg: 72,
      heightCm: 175,
      age: 30,
      gender: 'male',
      activityLevel: 'moderately_active',
      goalType,
    });
    const sum = result.proteinGrams * 4 + result.carbsGrams * 4 + result.fatGrams * 9;
    assert.equal(result.dailyCalories, sum, `Mismatch for goal ${goalType}`);
    assert.equal(result.isEstimate, true);
  }
});

test('Safety check refuses automatic weight loss for minors', () => {
  const check = evaluateGoalEligibility({ age: 16, healthFlags: [], goalType: 'lose_weight' });
  assert.equal(check.isMinor, true);
  assert.equal(check.restrictedAutoWeightLoss, true);
  assert.equal(check.effectiveGoalType, 'maintain_weight');
  assert.equal(check.wasAdjustedForSafety, true);
  assert.ok(check.notices.length >= 1);
});

test('Safety check refuses automatic weight loss when health contraindications are set', () => {
  const result = calculateNutritionTargets({
    weightKg: 65,
    heightCm: 165,
    age: 29,
    gender: 'female',
    activityLevel: 'lightly_active',
    goalType: 'lose_weight',
    healthFlags: ['pregnant_or_breastfeeding'],
  });
  assert.equal(result.eligibility.wasAdjustedForSafety, true);
  assert.equal(result.eligibility.effectiveGoalType, 'maintain_weight');
});
