export function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatReadableDate(dateKey) {
  if (!dateKey) return '';
  const dt = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return dateKey;
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateKey) {
  if (!dateKey) return '';
  const dt = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return dateKey;
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function clampPercent(val, max) {
  if (!max || max <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((val / max) * 100)));
}

export const ACTIVITY_OPTIONS = [
  {
    id: 'sedentary',
    label: 'Sedentary',
    factor: 1.2,
    description: 'Little or no exercise, mostly sitting or desk-based days.',
  },
  {
    id: 'lightly_active',
    label: 'Lightly active',
    factor: 1.375,
    description: 'Light exercise or sports 1–3 days per week.',
  },
  {
    id: 'moderately_active',
    label: 'Moderately active',
    factor: 1.55,
    description: 'Moderate exercise or sports 3–5 days per week.',
  },
  {
    id: 'very_active',
    label: 'Very active',
    factor: 1.725,
    description: 'Hard exercise or sports 6–7 days per week.',
  },
  {
    id: 'extremely_active',
    label: 'Extremely active',
    factor: 1.9,
    description: 'Intense daily exercise or physically demanding work.',
  },
];

export const GOAL_OPTIONS = [
  { id: 'lose_weight', label: 'Lose Weight', desc: 'Gentle, sustainable calorie deficit while protecting protein intake.' },
  { id: 'gain_weight', label: 'Gain Weight', desc: 'Gradual, steady calorie surplus for healthy weight gain.' },
  { id: 'build_muscle', label: 'Build Muscle', desc: 'Small surplus paired with higher protein to support strength training.' },
  { id: 'maintain_weight', label: 'Maintain Weight', desc: 'Stay aligned with your estimated maintenance calories.' },
  { id: 'improve_fitness', label: 'Improve General Fitness', desc: 'Balanced fuel for energy, stamina, and overall wellness.' },
];

export const HEALTH_FLAG_OPTIONS = [
  { id: 'pregnant_or_breastfeeding', label: 'Pregnant or breastfeeding' },
  { id: 'eating_disorder_history', label: 'Current or past eating disorder' },
  { id: 'chronic_metabolic_condition', label: 'Metabolic or endocrine condition (e.g., diabetes, thyroid)' },
  { id: 'medical_dietary_supervision', label: 'Following a medically prescribed diet' },
  { id: 'recovering_from_illness_or_surgery', label: 'Recovering from illness, injury, or surgery' },
];

export const FITNESS_ACTIVITY_LIST = [
  'Gym / Strength Training',
  'Walking',
  'Running',
  'Cycling',
  'Swimming',
  'Yoga',
  'Sports',
  'Cardio',
  'Other activities',
];

export const EXERCISE_CATEGORIES = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs',
  'Glutes',
  'Abs',
  'Full Body',
  'Cardio',
];

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
