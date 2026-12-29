import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  Leaf,
  AlertTriangle,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import {
  ACTIVITY_OPTIONS,
  GOAL_OPTIONS,
  HEALTH_FLAG_OPTIONS,
  FITNESS_ACTIVITY_LIST,
  WEEKDAYS,
} from '../lib/format';
import { Badge } from '../components/ui/Primitives';

const STEPS = [
  'Personal Info',
  'Activity Level',
  'Maintenance Estimate',
  'Fitness Goals',
  'Nutrition Targets',
  'Activity Setup',
  'Sleep & Recovery',
];

const MACRO_COLORS = {
  Protein: '#5C0702',
  Carbs: '#FFA175',
  Fat: '#C85A32',
};

export default function OnboardingPage() {
  const { user, refreshSession } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [calcLoading, setCalcLoading] = useState(false);
  const [calcResult, setCalcResult] = useState(null);
  const [editingMacros, setEditingMacros] = useState(false);
  const [customMacros, setCustomMacros] = useState(null);

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    age: 26,
    dateOfBirth: '',
    gender: 'prefer_not_to_say',
    heightCm: 170,
    currentWeightKg: 68,
    healthFlags: [],
    activityLevel: 'moderately_active',
    goalType: 'improve_fitness',
    pacePreference: 'moderate',
    targetWeightKg: '',
    desiredTimelineWeeks: '',
    fitnessExperience: 'beginner',
    primaryFocus: '',
    preferredActivities: ['Walking', 'Gym / Strength Training'],
    weeklyRoutine: WEEKDAYS.map((day) => ({
      day,
      activities: ['Mon', 'Wed', 'Fri'].includes(day) ? ['Gym / Strength Training'] : ['Walking'],
      focus: ['Mon', 'Wed', 'Fri'].includes(day) ? 'Strength' : 'Movement / Rest',
    })),
    typicalBedtime: '23:00',
    typicalWakeTime: '07:00',
    sleepGoalHours: 8,
    trainingFrequencyPerWeek: 3,
    recoveryPreferences: ['Stretching', 'Walks'],
  });

  const updateField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const toggleArrayItem = (key, val) =>
    setForm((prev) => {
      const list = prev[key] || [];
      return {
        ...prev,
        [key]: list.includes(val) ? list.filter((x) => x !== val) : [...list, val],
      };
    });

  const fetchCalculation = useCallback(
    async (overrideCustom = undefined) => {
      setCalcLoading(true);
      try {
        const res = await api.post('/onboarding/calculate', {
          age: Number(form.age) || 26,
          gender: form.gender,
          heightCm: Number(form.heightCm) || 170,
          currentWeightKg: Number(form.currentWeightKg) || 68,
          activityLevel: form.activityLevel,
          goalType: form.goalType,
          pacePreference: form.pacePreference,
          healthFlags: form.healthFlags,
          customMacros: overrideCustom !== undefined ? overrideCustom : customMacros,
        });
        setCalcResult(res);
      } catch (err) {
        toast.error(err.message || 'Could not calculate estimates.');
      } finally {
        setCalcLoading(false);
      }
    },
    [
      form.age,
      form.gender,
      form.heightCm,
      form.currentWeightKg,
      form.activityLevel,
      form.goalType,
      form.pacePreference,
      form.healthFlags,
      customMacros,
      toast,
    ]
  );

  useEffect(() => {
    if (step === 3 || step === 4 || step === 5) {
      fetchCalculation();
    }
  }, [step, fetchCalculation]);

  const handleDobChange = (dob) => {
    updateField('dateOfBirth', dob);
    if (dob) {
      const birth = new Date(dob);
      if (!Number.isNaN(birth.getTime())) {
        const today = new Date();
        let computed = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) computed -= 1;
        if (computed >= 13 && computed <= 110) updateField('age', computed);
      }
    }
  };

  const handleStartCustomMacros = () => {
    if (!calcResult) return;
    setCustomMacros({
      proteinGrams: calcResult.proteinGrams,
      carbsGrams: calcResult.carbsGrams,
      fatGrams: calcResult.fatGrams,
      fibreGrams: calcResult.fibreGrams,
      waterMl: calcResult.waterMl,
    });
    setEditingMacros(true);
  };

  const handleComplete = async () => {
    setSaving(true);
    try {
      await api.post('/onboarding/complete', {
        ...form,
        age: Number(form.age),
        heightCm: Number(form.heightCm),
        currentWeightKg: Number(form.currentWeightKg),
        dateOfBirth: form.dateOfBirth || null,
        targetWeightKg: form.targetWeightKg ? Number(form.targetWeightKg) : null,
        desiredTimelineWeeks: form.desiredTimelineWeeks ? Number(form.desiredTimelineWeeks) : null,
        sleepGoalHours: Number(form.sleepGoalHours),
        trainingFrequencyPerWeek: Number(form.trainingFrequencyPerWeek),
        customMacros: editingMacros && customMacros ? customMacros : null,
      });
      await refreshSession();
      toast.success('Your personalized FitFlow workspace is ready.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message || 'Could not complete onboarding.');
    } finally {
      setSaving(false);
    }
  };

  const macroData = calcResult
    ? [
        {
          name: 'Protein',
          grams: editingMacros && customMacros ? customMacros.proteinGrams : calcResult.proteinGrams,
          calories: (editingMacros && customMacros ? customMacros.proteinGrams : calcResult.proteinGrams) * 4,
        },
        {
          name: 'Carbs',
          grams: editingMacros && customMacros ? customMacros.carbsGrams : calcResult.carbsGrams,
          calories: (editingMacros && customMacros ? customMacros.carbsGrams : calcResult.carbsGrams) * 4,
        },
        {
          name: 'Fat',
          grams: editingMacros && customMacros ? customMacros.fatGrams : calcResult.fatGrams,
          calories: (editingMacros && customMacros ? customMacros.fatGrams : calcResult.fatGrams) * 9,
        },
      ]
    : [];

  const liveMacroCalories = macroData.reduce((s, d) => s + d.calories, 0);

  return (
    <div className="min-h-screen bg-[#FFF4EC] py-8 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        {/* Top Brand */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#5C0702] text-white flex items-center justify-center">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display text-xl text-[#3A0805] leading-none">FitFlow Setup</div>
              <div className="text-xs text-[#8F5D57] mt-0.5">
                Step {step} of {STEPS.length} — {STEPS[step - 1]}
              </div>
            </div>
          </div>
          <Badge tone="sage">{Math.round((step / STEPS.length) * 100)}% complete</Badge>
        </div>

        {/* Step progress bar */}
        <div className="grid grid-cols-7 gap-1.5 mb-8">
          {STEPS.map((label, idx) => {
            const num = idx + 1;
            const done = num < step;
            const active = num === step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => num <= step && setStep(num)}
                className={`h-2 rounded-full transition-all ${
                  active ? 'bg-[#5C0702]' : done ? 'bg-[#FFA175]' : 'bg-[#F5C2A9]'
                }`}
                title={`${num}. ${label}`}
              />
            );
          })}
        </div>

        <div className="card-surface p-6 sm:p-9 animate-fade-in">
          {/* STEP 1 */}
          {step === 1 && (
            <div>
              <h1 className="font-display text-2xl sm:text-3xl text-[#3A0805]">Tell us about yourself</h1>
              <p className="text-sm text-[#6E3E3A] mt-1.5 mb-6">
                These details are used only to calculate transparent energy estimates with the Mifflin-St Jeor equation.
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Full name</label>
                  <input
                    className="input-field"
                    value={form.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    placeholder="Your full name"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Age (years)</label>
                  <input
                    type="number"
                    min={13}
                    max={110}
                    className="input-field"
                    value={form.age}
                    onChange={(e) => updateField('age', e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1.5">
                    Date of birth <span className="text-[#8F5D57]">(optional)</span>
                  </label>
                  <input
                    type="date"
                    className="input-field"
                    value={form.dateOfBirth}
                    onChange={(e) => handleDobChange(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1.5">
                    Calculation reference <span className="text-[#8F5D57]">(optional)</span>
                  </label>
                  <select
                    className="input-field"
                    value={form.gender}
                    onChange={(e) => updateField('gender', e.target.value)}
                  >
                    <option value="prefer_not_to_say">Prefer not to say (midpoint estimate)</option>
                    <option value="female">Female formula (-161 constant)</option>
                    <option value="male">Male formula (+5 constant)</option>
                    <option value="non_binary">Non-binary (midpoint estimate)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Height (cm)</label>
                    <input
                      type="number"
                      min={90}
                      max={250}
                      className="input-field"
                      value={form.heightCm}
                      onChange={(e) => updateField('heightCm', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Weight (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      min={25}
                      max={350}
                      className="input-field"
                      value={form.currentWeightKg}
                      onChange={(e) => updateField('currentWeightKg', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-[#F8D3BF]">
                <div className="text-xs font-semibold text-[#3A0805] mb-1">
                  Optional health & safety check
                </div>
                <p className="text-xs text-[#8F5D57] mb-3">
                  Select any that apply so FitFlow avoids prescribing automatic calorie deficits when extra care is warranted.
                </p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {HEALTH_FLAG_OPTIONS.map((opt) => {
                    const checked = form.healthFlags.includes(opt.id);
                    return (
                      <label
                        key={opt.id}
                        className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 cursor-pointer text-xs transition ${
                          checked
                            ? 'bg-[#FFD0B8] border-[#FFA175] text-[#3A0805]'
                            : 'bg-[#FFF8F3] border-[#F5C2A9] text-[#5C2A25] hover:bg-[#FFE6D8]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleArrayItem('healthFlags', opt.id)}
                          className="mt-0.5 accent-[#5C0702]"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div>
              <h1 className="font-display text-2xl sm:text-3xl text-[#3A0805]">Your typical activity level</h1>
              <p className="text-sm text-[#6E3E3A] mt-1.5 mb-6">
                Choose the option that best matches your average week. You can update this anytime in your profile.
              </p>

              <div className="space-y-3">
                {ACTIVITY_OPTIONS.map((opt) => {
                  const selected = form.activityLevel === opt.id;
                  return (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => updateField('activityLevel', opt.id)}
                      className={`w-full text-left rounded-2xl border p-4 sm:p-5 flex items-center justify-between gap-4 transition ${
                        selected
                          ? 'bg-[#FFD0B8] border-[#FFA175] ring-1 ring-[#FFA175]/30'
                          : 'bg-[#FFF8F3] border-[#F5C2A9] hover:bg-[#FFE6D8]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#3A0805]">{opt.label}</span>
                          <Badge tone={selected ? 'sage' : 'neutral'}>× {opt.factor}</Badge>
                        </div>
                        <p className="text-xs text-[#6E3E3A] mt-1">{opt.description}</p>
                      </div>
                      <div
                        className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                          selected ? 'bg-[#5C0702] border-[#5C0702] text-white' : 'border-[#EFA683]'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div>
              <h1 className="font-display text-2xl sm:text-3xl text-[#3A0805]">
                Estimated maintenance calories
              </h1>
              <p className="text-sm text-[#6E3E3A] mt-1.5 mb-6">
                Calculated using the Mifflin-St Jeor equation multiplied by your selected activity factor.
              </p>

              {calcLoading || !calcResult ? (
                <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#74443F]">
                  <Loader2 className="w-5 h-5 animate-spin text-[#5C0702]" />
                  Calculating estimates...
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="card-warm p-6">
                      <div className="text-xs uppercase tracking-wider text-[#8F5D57] font-medium">
                        Estimated BMR
                      </div>
                      <div className="font-display text-4xl text-[#3A0805] mt-2 tabular-nums">
                        {calcResult.bmr.toLocaleString()}
                        <span className="text-base font-sans text-[#74443F] ml-1.5">kcal/day</span>
                      </div>
                      <p className="text-xs text-[#6E3E3A] mt-2">
                        Resting energy expenditure estimate at complete rest.
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#FFD0B8] border border-[#FFA175] p-6">
                      <div className="text-xs uppercase tracking-wider text-[#5C0702] font-medium">
                        Estimated Maintenance (TDEE)
                      </div>
                      <div className="font-display text-4xl text-[#3A0805] mt-2 tabular-nums">
                        {calcResult.tdee.toLocaleString()}
                        <span className="text-base font-sans text-[#5C0702] ml-1.5">kcal/day</span>
                      </div>
                      <p className="text-xs text-[#5C0702] mt-2">
                        BMR × {calcResult.activityFactor} ({calcResult.activityLabel})
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#FFF8F3] border border-[#F5C2A9] p-5 text-xs text-[#5C2A25] leading-relaxed space-y-2">
                    <div className="flex items-center gap-2 font-semibold text-[#3A0805]">
                      <Info className="w-4 h-4 text-[#5C0702]" />
                      How this estimate works
                    </div>
                    <p className="font-mono text-[11px] bg-[#FFE4D6] rounded-lg px-3 py-2 text-[#3A0805]">
                      BMR = (10 × {form.currentWeightKg} kg) + (6.25 × {form.heightCm} cm) - (5 × {form.age}) {calcResult.offset >= 0 ? `+ ${calcResult.offset}` : `- ${Math.abs(calcResult.offset)}`} = {calcResult.bmr} kcal
                    </p>
                    <p>
                      <strong>Important:</strong> These figures are population-level <em>estimates</em>, not measured
                      metabolic values. Real maintenance needs vary with genetics, body composition, sleep, stress, and daily
                      movement.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <div>
              <h1 className="font-display text-2xl sm:text-3xl text-[#3A0805]">Choose your primary goal</h1>
              <p className="text-sm text-[#6E3E3A] mt-1.5 mb-6">
                FitFlow uses gentle, sustainable adjustments and never sets aggressive calorie deficits or surpluses.
              </p>

              <div className="grid sm:grid-cols-2 gap-3 mb-6">
                {GOAL_OPTIONS.map((opt) => {
                  const selected = form.goalType === opt.id;
                  return (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => {
                        setEditingMacros(false);
                        setCustomMacros(null);
                        updateField('goalType', opt.id);
                      }}
                      className={`text-left rounded-2xl border p-4 transition ${
                        selected
                          ? 'bg-[#FFD0B8] border-[#FFA175] ring-1 ring-[#FFA175]/30'
                          : 'bg-[#FFF8F3] border-[#F5C2A9] hover:bg-[#FFE6D8]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[#3A0805]">{opt.label}</span>
                        {selected && <Check className="w-4 h-4 text-[#5C0702]" />}
                      </div>
                      <p className="text-xs text-[#6E3E3A] mt-1 leading-snug">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>

              {calcResult?.eligibility?.notices?.length > 0 && (
                <div className="mb-6 rounded-2xl bg-[#FFE2D2] border border-[#F4B494] p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#5C0702]">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Safety Eligibility Notice
                  </div>
                  {calcResult.eligibility.notices.map((msg, i) => (
                    <p key={i} className="text-xs text-[#5C0702] leading-relaxed">
                      {msg}
                    </p>
                  ))}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-[#F8D3BF]">
                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1.5">
                    Pace preference
                  </label>
                  <select
                    className="input-field"
                    value={form.pacePreference}
                    onChange={(e) => updateField('pacePreference', e.target.value)}
                  >
                    <option value="gentle">Gentle & gradual</option>
                    <option value="moderate">Moderate & steady</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1.5">
                    Fitness experience
                  </label>
                  <select
                    className="input-field"
                    value={form.fitnessExperience}
                    onChange={(e) => updateField('fitnessExperience', e.target.value)}
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1.5">
                    Target weight (kg) <span className="text-[#8F5D57]">(optional)</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    className="input-field"
                    value={form.targetWeightKg}
                    onChange={(e) => updateField('targetWeightKg', e.target.value)}
                    placeholder="Optional"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1.5">
                    Desired timeline (weeks) <span className="text-[#8F5D57]">(optional)</span>
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={156}
                    className="input-field"
                    value={form.desiredTimelineWeeks}
                    onChange={(e) => updateField('desiredTimelineWeeks', e.target.value)}
                    placeholder="e.g., 16"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#3A0805] mb-1.5">
                    Primary focus note <span className="text-[#8F5D57]">(optional)</span>
                  </label>
                  <input
                    className="input-field"
                    value={form.primaryFocus}
                    onChange={(e) => updateField('primaryFocus', e.target.value)}
                    placeholder="e.g., Feel more energetic and stay consistent with 3 workouts a week"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 5 */}
          {step === 5 && (
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl text-[#3A0805]">
                    Your personalized nutrition targets
                  </h1>
                  <p className="text-sm text-[#6E3E3A] mt-1">
                    Daily calories stay strictly consistent with macronutrients: (Protein × 4) + (Carbs × 4) + (Fat × 9).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (editingMacros) {
                      setEditingMacros(false);
                      setCustomMacros(null);
                      fetchCalculation(null);
                    } else {
                      handleStartCustomMacros();
                    }
                  }}
                  className="btn-secondary text-xs"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  {editingMacros ? 'Reset to Recommended' : 'Edit Targets'}
                </button>
              </div>

              {!calcResult ? (
                <div className="py-12 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-[#5C0702]" />
                </div>
              ) : (
                <div className="grid md:grid-cols-12 gap-6 items-center">
                  <div className="md:col-span-5 h-60 relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={macroData}
                          dataKey="calories"
                          nameKey="name"
                          innerRadius={62}
                          outerRadius={92}
                          paddingAngle={3}
                        >
                          {macroData.map((entry) => (
                            <Cell key={entry.name} fill={MACRO_COLORS[entry.name]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val, name, item) => [`${item.payload.grams} g (${val} kcal)`, name]}
                          contentStyle={{
                            borderRadius: 12,
                            border: '1px solid #F5C2A9',
                            backgroundColor: '#FFFFFF',
                            fontSize: 12,
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="font-display text-3xl text-[#3A0805] tabular-nums">
                        {liveMacroCalories.toLocaleString()}
                      </span>
                      <span className="text-[11px] uppercase tracking-wider text-[#8F5D57]">kcal / day</span>
                    </div>
                  </div>

                  <div className="md:col-span-7 space-y-3">
                    {editingMacros && customMacros ? (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-[#3A0805] mb-1">Protein (g)</label>
                          <input
                            type="number"
                            min={20}
                            max={600}
                            className="input-field"
                            value={customMacros.proteinGrams}
                            onChange={(e) =>
                              setCustomMacros({ ...customMacros, proteinGrams: Number(e.target.value) || 0 })
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#3A0805] mb-1">Carbohydrates (g)</label>
                          <input
                            type="number"
                            min={0}
                            max={1200}
                            className="input-field"
                            value={customMacros.carbsGrams}
                            onChange={(e) =>
                              setCustomMacros({ ...customMacros, carbsGrams: Number(e.target.value) || 0 })
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#3A0805] mb-1">Fat (g)</label>
                          <input
                            type="number"
                            min={15}
                            max={400}
                            className="input-field"
                            value={customMacros.fatGrams}
                            onChange={(e) =>
                              setCustomMacros({ ...customMacros, fatGrams: Number(e.target.value) || 0 })
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#3A0805] mb-1">Fibre (g)</label>
                          <input
                            type="number"
                            min={5}
                            max={120}
                            className="input-field"
                            value={customMacros.fibreGrams}
                            onChange={(e) =>
                              setCustomMacros({ ...customMacros, fibreGrams: Number(e.target.value) || 0 })
                            }
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="block text-xs font-medium text-[#3A0805] mb-1">Daily Water (ml)</label>
                          <input
                            type="number"
                            step={50}
                            min={500}
                            max={10000}
                            className="input-field"
                            value={customMacros.waterMl}
                            onChange={(e) =>
                              setCustomMacros({ ...customMacros, waterMl: Number(e.target.value) || 0 })
                            }
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {[
                          { label: 'Protein', val: `${calcResult.proteinGrams} g`, color: '#5C0702', sub: `${calcResult.proteinGrams * 4} kcal` },
                          { label: 'Carbs', val: `${calcResult.carbsGrams} g`, color: '#E07A50', sub: `${calcResult.carbsGrams * 4} kcal` },
                          { label: 'Fat', val: `${calcResult.fatGrams} g`, color: '#5C0702', sub: `${calcResult.fatGrams * 9} kcal` },
                          { label: 'Fibre', val: `${calcResult.fibreGrams} g`, color: '#FFA175', sub: 'Daily guideline' },
                          { label: 'Water', val: `${(calcResult.waterMl / 1000).toFixed(2)} L`, color: '#C85A32', sub: `${calcResult.waterMl} ml` },
                          { label: 'Est. TDEE', val: `${calcResult.tdee}`, color: '#7A1F14', sub: 'Maintenance kcal' },
                        ].map((item) => (
                          <div key={item.label} className="rounded-2xl bg-[#FFF8F3] border border-[#F5C2A9] p-3.5">
                            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#74443F]">
                              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                              {item.label}
                            </div>
                            <div className="text-lg font-semibold text-[#3A0805] mt-1 tabular-nums">{item.val}</div>
                            <div className="text-[10px] text-[#8F5D57]">{item.sub}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    <p className="text-[11px] text-[#8F5D57] bg-[#FFE6D8] rounded-xl px-3.5 py-2.5">
                      Formula check: ({macroData[0]?.grams}×4) + ({macroData[1]?.grams}×4) + ({macroData[2]?.grams}×9) ={' '}
                      <strong>{liveMacroCalories} kcal</strong>. Targets are editable anytime under Nutrition.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 6 */}
          {step === 6 && (
            <div>
              <h1 className="font-display text-2xl sm:text-3xl text-[#3A0805]">Your activities & weekly rhythm</h1>
              <p className="text-sm text-[#6E3E3A] mt-1.5 mb-5">
                Select the activities you enjoy and sketch out a flexible weekly routine.
              </p>

              <div className="flex flex-wrap gap-2 mb-6">
                {FITNESS_ACTIVITY_LIST.map((act) => {
                  const active = form.preferredActivities.includes(act);
                  return (
                    <button
                      type="button"
                      key={act}
                      onClick={() => toggleArrayItem('preferredActivities', act)}
                      className={`px-3.5 py-2 rounded-full text-xs font-medium border transition ${
                        active
                          ? 'bg-[#5C0702] border-[#5C0702] text-white'
                          : 'bg-[#FFF8F3] border-[#F4BC9F] text-[#3A0805] hover:bg-[#FFE4D6]'
                      }`}
                    >
                      {act}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#8F5D57]">
                  Weekly Routine Sketch
                </div>
                {form.weeklyRoutine.map((row, idx) => (
                  <div
                    key={row.day}
                    className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 rounded-xl bg-[#FFF8F3] border border-[#F5C2A9] px-4 py-2.5"
                  >
                    <span className="w-12 text-xs font-semibold text-[#5C0702]">{row.day}</span>
                    <input
                      className="input-field py-1.5 text-xs flex-1"
                      value={row.focus}
                      placeholder="e.g., Upper Body, Easy Walk, Rest Day"
                      onChange={(e) => {
                        const next = [...form.weeklyRoutine];
                        next[idx] = { ...next[idx], focus: e.target.value };
                        updateField('weeklyRoutine', next);
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 7 */}
          {step === 7 && (
            <div>
              <h1 className="font-display text-2xl sm:text-3xl text-[#3A0805]">Sleep & recovery preferences</h1>
              <p className="text-sm text-[#6E3E3A] mt-1.5 mb-6">
                Optional preferences to personalize your sleep and recovery tracker views.
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Typical bedtime</label>
                  <input
                    type="time"
                    className="input-field"
                    value={form.typicalBedtime}
                    onChange={(e) => updateField('typicalBedtime', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Typical wake-up time</label>
                  <input
                    type="time"
                    className="input-field"
                    value={form.typicalWakeTime}
                    onChange={(e) => updateField('typicalWakeTime', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Sleep goal (hours/night)</label>
                  <input
                    type="number"
                    step="0.5"
                    min={4}
                    max={14}
                    className="input-field"
                    value={form.sleepGoalHours}
                    onChange={(e) => updateField('sleepGoalHours', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1.5">
                    Training frequency (days/week)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={14}
                    className="input-field"
                    value={form.trainingFrequencyPerWeek}
                    onChange={(e) => updateField('trainingFrequencyPerWeek', e.target.value)}
                  />
                </div>
              </div>

              <div className="mt-6">
                <div className="text-xs font-medium text-[#3A0805] mb-2">Preferred recovery habits</div>
                <div className="flex flex-wrap gap-2">
                  {['Stretching', 'Walks', 'Mobility flow', 'Breathing exercises', 'Sauna / warm bath', 'Early sleep', 'Screen-free evening'].map(
                    (item) => {
                      const active = form.recoveryPreferences.includes(item);
                      return (
                        <button
                          type="button"
                          key={item}
                          onClick={() => toggleArrayItem('recoveryPreferences', item)}
                          className={`px-3.5 py-2 rounded-full text-xs font-medium border transition ${
                            active
                              ? 'bg-[#5C0702] border-[#5C0702] text-white'
                              : 'bg-[#FFF8F3] border-[#F4BC9F] text-[#3A0805] hover:bg-[#FFE4D6]'
                          }`}
                        >
                          {item}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="flex items-center justify-between gap-3 mt-8 pt-6 border-t border-[#F8D3BF]">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1 || saving}
              className="btn-secondary"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>

            {step < STEPS.length ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length, s + 1))}
                className="btn-primary"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="button" onClick={handleComplete} disabled={saving} className="btn-primary">
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving Plan...
                  </>
                ) : (
                  <>
                    Finish & Open Dashboard
                    <Check className="w-4 h-4" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
