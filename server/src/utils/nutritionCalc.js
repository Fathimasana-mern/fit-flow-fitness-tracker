export const ACTIVITY_FACTORS = {
  sedentary: {
    factor: 1.2,
    label: 'Sedentary',
    description: 'Little or no exercise, mostly desk-based routine.',
  },
  lightly_active: {
    factor: 1.375,
    label: 'Lightly active',
    description: 'Light exercise or sports 1–3 days per week.',
  },
  moderately_active: {
    factor: 1.55,
    label: 'Moderately active',
    description: 'Moderate exercise or sports 3–5 days per week.',
  },
  very_active: {
    factor: 1.725,
    label: 'Very active',
    description: 'Hard exercise or sports 6–7 days per week.',
  },
  extremely_active: {
    factor: 1.9,
    label: 'Extremely active',
    description: 'Very intense daily training or physically demanding work.',
  },
};

export const HEALTH_CONTRAINDICATIONS = [
  'pregnant_or_breastfeeding',
  'eating_disorder_history',
  'chronic_metabolic_condition',
  'medical_dietary_supervision',
  'recovering_from_illness_or_surgery',
];

export const GOAL_LABELS = {
  lose_weight: 'Lose Weight',
  gain_weight: 'Gain Weight',
  build_muscle: 'Build Muscle',
  maintain_weight: 'Maintain Weight',
  improve_fitness: 'Improve General Fitness',
};

/**
 * Mifflin-St Jeor equation for estimated Basal Metabolic Rate (BMR).
 * NOTE: These are population-level estimates, not measured metabolic values.
 */
export function calculateBMR({ weightKg, heightCm, age, gender = 'prefer_not_to_say' }) {
  const base = 10 * Number(weightKg) + 6.25 * Number(heightCm) - 5 * Number(age);
  if (gender === 'male') {
    return { bmr: Math.round(base + 5), formulaUsed: 'mifflin_male', offset: 5 };
  }
  if (gender === 'female') {
    return { bmr: Math.round(base - 161), formulaUsed: 'mifflin_female', offset: -161 };
  }
  // Neutral midpoint estimate when gender is omitted/unspecified
  return { bmr: Math.round(base - 78), formulaUsed: 'mifflin_midpoint', offset: -78 };
}

export function calculateTDEE(bmr, activityLevel) {
  const entry = ACTIVITY_FACTORS[activityLevel] || ACTIVITY_FACTORS.moderately_active;
  return {
    tdee: Math.round(bmr * entry.factor),
    activityFactor: entry.factor,
    activityLabel: entry.label,
  };
}

/**
 * Checks eligibility for automated deficit/surplus targets.
 * Refuses automatic weight-loss targets for minors (<18) or users with contraindications.
 */
export function evaluateGoalEligibility({ age, healthFlags = [], goalType }) {
  const notices = [];
  const isMinor = Number(age) < 18;
  const hasContraindication = Array.isArray(healthFlags) && healthFlags.length > 0;
  let restrictedAutoWeightLoss = false;
  let restrictedAutoSurplus = false;

  if (isMinor) {
    restrictedAutoWeightLoss = true;
    restrictedAutoSurplus = true;
    notices.push(
      'Because you are under 18, FitFlow does not prescribe automatic weight-loss or aggressive calorie targets. Estimates default to maintenance to support healthy growth. Please consult a parent, guardian, or pediatric healthcare provider for personalized nutrition goals.'
    );
  }

  if (hasContraindication) {
    restrictedAutoWeightLoss = true;
    if (healthFlags.includes('pregnant_or_breastfeeding') || healthFlags.includes('medical_dietary_supervision')) {
      restrictedAutoSurplus = true;
    }
    notices.push(
      'Because you indicated a health consideration requiring care, FitFlow will not apply an automatic calorie deficit. Maintenance calories are shown as an informational baseline only—please consult a qualified healthcare professional or registered dietitian.'
    );
  }

  const effectiveGoalType =
    goalType === 'lose_weight' && restrictedAutoWeightLoss
      ? 'maintain_weight'
      : (goalType === 'gain_weight' || goalType === 'build_muscle') && restrictedAutoSurplus
        ? 'maintain_weight'
        : goalType;

  return {
    isMinor,
    hasContraindication,
    restrictedAutoWeightLoss,
    restrictedAutoSurplus,
    requestedGoalType: goalType,
    effectiveGoalType,
    wasAdjustedForSafety: effectiveGoalType !== goalType,
    notices,
  };
}

/**
 * Calculates conservative, non-aggressive daily calorie target and consistent macro split.
 * Guarantees Calories = (Protein * 4) + (Carbohydrates * 4) + (Fat * 9).
 */
export function calculateNutritionTargets({
  weightKg,
  heightCm,
  age,
  gender = 'prefer_not_to_say',
  activityLevel = 'moderately_active',
  goalType = 'maintain_weight',
  healthFlags = [],
  pacePreference = 'moderate', // 'gentle' | 'moderate'
  customMacros = null, // optional { proteinGrams, carbsGrams, fatGrams, fibreGrams, waterMl }
}) {
  const { bmr, formulaUsed, offset } = calculateBMR({ weightKg, heightCm, age, gender });
  const { tdee, activityFactor, activityLabel } = calculateTDEE(bmr, activityLevel);
  const eligibility = evaluateGoalEligibility({ age, healthFlags, goalType });

  let calorieDelta = 0;
  if (!eligibility.wasAdjustedForSafety) {
    switch (eligibility.effectiveGoalType) {
      case 'lose_weight':
        // Conservative deficit (max 400 kcal/day below estimated TDEE, never below 1200/1500 safety floor)
        calorieDelta = pacePreference === 'gentle' ? -250 : -375;
        break;
      case 'gain_weight':
        calorieDelta = pacePreference === 'gentle' ? 200 : 325;
        break;
      case 'build_muscle':
        calorieDelta = pacePreference === 'gentle' ? 150 : 250;
        break;
      case 'improve_fitness':
      case 'maintain_weight':
      default:
        calorieDelta = 0;
        break;
    }
  }

  const safetyFloor = gender === 'male' ? 1500 : gender === 'female' ? 1200 : 1350;
  let targetCalories = Math.round(tdee + calorieDelta);

  const floorApplied =
    eligibility.effectiveGoalType === 'lose_weight' &&
    !eligibility.isMinor &&
    targetCalories < safetyFloor;

  if (floorApplied) {
    targetCalories = safetyFloor;
    eligibility.notices.push(
      `Your target was gently raised to a minimum safety guideline of ${safetyFloor} kcal/day so your deficit is not overly aggressive.`
    );
  }

  // Round to nearest 5 for cleaner UX while preserving exact macro sum
  let proteinGrams;
  let fatGrams;
  let carbsGrams;
  let fibreGrams;
  let waterMl;

  if (customMacros && Number.isFinite(Number(customMacros.proteinGrams)) && Number.isFinite(Number(customMacros.carbsGrams)) && Number.isFinite(Number(customMacros.fatGrams))) {
    proteinGrams = Math.max(0, Math.round(Number(customMacros.proteinGrams)));
    carbsGrams = Math.max(0, Math.round(Number(customMacros.carbsGrams)));
    fatGrams = Math.max(0, Math.round(Number(customMacros.fatGrams)));
    fibreGrams = Number.isFinite(Number(customMacros.fibreGrams))
      ? Math.max(10, Math.round(Number(customMacros.fibreGrams)))
      : Math.max(25, Math.round(((proteinGrams * 4 + carbsGrams * 4 + fatGrams * 9) / 1000) * 14));
    waterMl = Number.isFinite(Number(customMacros.waterMl))
      ? Math.max(1000, Math.round(Number(customMacros.waterMl)))
      : Math.round(Math.max(2000, Number(weightKg) * 33));
  } else {
    // Evidence-informed protein per kg depending on goal
    const proteinPerKg =
      eligibility.effectiveGoalType === 'build_muscle'
        ? 1.8
        : eligibility.effectiveGoalType === 'lose_weight'
          ? 1.6
          : eligibility.effectiveGoalType === 'improve_fitness'
            ? 1.5
            : 1.4;

    proteinGrams = Math.round(Math.min(220, Math.max(55, Number(weightKg) * proteinPerKg)));
    const fatRatio = eligibility.effectiveGoalType === 'build_muscle' ? 0.25 : 0.28;
    fatGrams = Math.round(Math.max(40, (targetCalories * fatRatio) / 9));

    let remainingForCarbs = targetCalories - proteinGrams * 4 - fatGrams * 9;
    if (remainingForCarbs < 100 * 4) {
      // Balance macros proportionally if calories are low
      proteinGrams = Math.round((targetCalories * 0.28) / 4);
      fatGrams = Math.round((targetCalories * 0.27) / 9);
      remainingForCarbs = targetCalories - proteinGrams * 4 - fatGrams * 9;
    }
    carbsGrams = Math.max(50, Math.round(remainingForCarbs / 4));

    // Exact consistency guarantee
    fibreGrams = Math.max(25, Math.min(45, Math.round((targetCalories / 1000) * 14)));
    waterMl = Math.round((Math.max(2000, Math.min(4200, Number(weightKg) * 33))) / 50) * 50;
  }

  const macroCalories = proteinGrams * 4 + carbsGrams * 4 + fatGrams * 9;

  return {
    bmr,
    formulaUsed,
    offset,
    tdee,
    activityFactor,
    activityLabel,
    calorieDelta: macroCalories - tdee,
    dailyCalories: macroCalories,
    proteinGrams,
    carbsGrams,
    fatGrams,
    fibreGrams,
    waterMl,
    eligibility,
    isEstimate: true,
    explanation: `BMR (${bmr} kcal/day) is estimated with the Mifflin-St Jeor equation using your weight (${weightKg} kg), height (${heightCm} cm), and age (${age} yrs). Multiplying by your ${activityLabel.toLowerCase()} factor (${activityFactor}) gives an estimated maintenance TDEE of ${tdee} kcal/day. Daily calories exactly match (Protein × 4) + (Carbs × 4) + (Fat × 9) = ${macroCalories} kcal.`,
  };
}

export function verifyMacroConsistency({ proteinGrams, carbsGrams, fatGrams }) {
  const p = Math.max(0, Number(proteinGrams) || 0);
  const c = Math.max(0, Number(carbsGrams) || 0);
  const f = Math.max(0, Number(fatGrams) || 0);
  return Math.round(p * 4 + c * 4 + f * 9);
}
