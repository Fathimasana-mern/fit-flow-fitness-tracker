import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Droplets, Plus, Trash2, Save, Info, ArrowRight } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { api } from '../lib/api';
import { todayKey } from '../lib/format';
import { PageHeader, ProgressBar, LoadingState, Badge } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const COLORS = ['#5C0702', '#FFA175', '#C85A32'];

export default function NutritionPage() {
  const { refreshSession } = useAuth();
  const toast = useToast();
  const [date, setDate] = useState(todayKey());
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [target, setTarget] = useState(null);
  const [foodSummary, setFoodSummary] = useState({ totals: { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 } });
  const [water, setWater] = useState({ logs: [], totalMl: 0, targetMl: 2500 });
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    proteinGrams: 120,
    carbsGrams: 220,
    fatGrams: 65,
    fibreGrams: 28,
    waterMl: 2500,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, fRes, wRes] = await Promise.all([
        api.get('/profile'),
        api.get(`/food-logs?date=${date}`),
        api.get(`/water-logs?date=${date}`),
      ]);
      setProfile(pRes.profile);
      setTarget(pRes.nutritionTarget);
      if (pRes.nutritionTarget) {
        setForm({
          proteinGrams: pRes.nutritionTarget.proteinGrams,
          carbsGrams: pRes.nutritionTarget.carbsGrams,
          fatGrams: pRes.nutritionTarget.fatGrams,
          fibreGrams: pRes.nutritionTarget.fibreGrams,
          waterMl: pRes.nutritionTarget.waterMl,
        });
      }
      setFoodSummary({ totals: fRes.totals });
      setWater(wRes);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [date, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const computedCalories =
    Math.round((Number(form.proteinGrams) || 0) * 4) +
    Math.round((Number(form.carbsGrams) || 0) * 4) +
    Math.round((Number(form.fatGrams) || 0) * 9);

  const saveTargets = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/profile/nutrition-target', {
        proteinGrams: Number(form.proteinGrams),
        carbsGrams: Number(form.carbsGrams),
        fatGrams: Number(form.fatGrams),
        fibreGrams: Number(form.fibreGrams),
        waterMl: Number(form.waterMl),
      });
      toast.success('Nutrition targets updated.');
      await refreshSession();
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const addWater = async (amountMl) => {
    try {
      await api.post('/water-logs', { date, amountMl });
      toast.success(`Logged ${amountMl} ml water.`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const removeWater = async (id) => {
    try {
      await api.delete(`/water-logs/${id}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading && !target && !profile) return <LoadingState message="Loading nutrition overview..." />;

  const pieData = [
    { name: 'Protein', grams: form.proteinGrams, value: form.proteinGrams * 4 },
    { name: 'Carbs', grams: form.carbsGrams, value: form.carbsGrams * 4 },
    { name: 'Fat', grams: form.fatGrams, value: form.fatGrams * 9 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nutrition Targets"
        subtitle="Review your personalized daily targets, macro consistency, and hydration."
        action={
          <>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field py-2 text-xs w-auto" />
            <Link to="/food-diary" className="btn-primary text-xs">
              Open Food Diary <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </>
        }
      />

      {/* Today's progress against target */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-[#3A0805]">Daily Progress</h2>
            {target?.isCustomized ? <Badge tone="sand">Customized</Badge> : <Badge tone="sage">Calculated Estimate</Badge>}
          </div>
          <div className="space-y-4">
            <ProgressBar label="Calories" value={foodSummary.totals.calories} max={computedCalories} unit="kcal" color="#5C0702" showNumbers />
            <ProgressBar label="Protein" value={foodSummary.totals.protein} max={form.proteinGrams} unit="g" color="#FFA175" showNumbers />
            <ProgressBar label="Carbohydrates" value={foodSummary.totals.carbs} max={form.carbsGrams} unit="g" color="#E07A50" showNumbers />
            <ProgressBar label="Fat" value={foodSummary.totals.fat} max={form.fatGrams} unit="g" color="#5C0702" showNumbers />
            <ProgressBar label="Fibre" value={foodSummary.totals.fibre} max={form.fibreGrams} unit="g" color="#FF8B57" showNumbers />
            <ProgressBar label="Water" value={water.totalMl} max={form.waterMl} unit="ml" color="#C85A32" showNumbers />
          </div>
        </div>

        <div className="lg:col-span-5 card-surface p-6 flex flex-col items-center justify-center">
          <h2 className="text-lg font-medium text-[#3A0805] self-start mb-2">Macro Breakdown</h2>
          <div className="h-56 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={90} paddingAngle={3}>
                  {pieData.map((entry, idx) => (
                    <Cell key={entry.name} fill={COLORS[idx]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val, name, p) => [`${p.payload.grams} g (${val} kcal)`, name]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-display text-3xl text-[#3A0805] tabular-nums">{computedCalories}</span>
              <span className="text-[11px] uppercase tracking-wider text-[#8F5D57]">kcal / day</span>
            </div>
          </div>
          <div className="flex gap-4 text-xs text-[#5C2A25] mt-2">
            {pieData.map((d, i) => (
              <span key={d.name} className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                {d.name}: {computedCalories ? Math.round((d.value / computedCalories) * 100) : 0}%
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Edit Targets + Water Logger */}
      <div className="grid lg:grid-cols-12 gap-5">
        <form onSubmit={saveTargets} className="lg:col-span-7 card-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-[#3A0805]">Edit Nutrition Targets</h2>
            <span className="text-xs font-medium text-[#5C0702] tabular-nums">Total: {computedCalories} kcal</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              { key: 'proteinGrams', label: 'Protein (g)', note: '4 kcal / g' },
              { key: 'carbsGrams', label: 'Carbohydrates (g)', note: '4 kcal / g' },
              { key: 'fatGrams', label: 'Fat (g)', note: '9 kcal / g' },
              { key: 'fibreGrams', label: 'Fibre (g)', note: 'Daily guideline' },
              { key: 'waterMl', label: 'Water Target (ml)', note: 'Hydration target' },
            ].map((field) => (
              <div key={field.key}>
                <label className="flex justify-between text-xs font-medium text-[#3A0805] mb-1">
                  <span>{field.label}</span>
                  <span className="text-[#8F5D57]">{field.note}</span>
                </label>
                <input
                  type="number"
                  className="input-field"
                  value={form[field.key]}
                  onChange={(e) => setForm({ ...form, [field.key]: Number(e.target.value) || 0 })}
                />
              </div>
            ))}
          </div>
          <div className="rounded-xl bg-[#FFE6D8] px-4 py-3 text-xs text-[#5C2A25] flex items-start gap-2">
            <Info className="w-4 h-4 text-[#5C0702] shrink-0 mt-0.5" />
            <span>
              Estimated BMR: <strong>{profile?.estimatedBmr || '—'} kcal</strong> • Estimated TDEE:{' '}
              <strong>{profile?.estimatedTdee || '—'} kcal</strong>. Calories always equal (Protein × 4) + (Carbs × 4) + (Fat × 9).
              Activity calories are never added back automatically to avoid double-counting.
            </span>
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="w-4 h-4" /> Save Targets
          </button>
        </form>

        <div className="lg:col-span-5 card-surface p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-[#3A0805] flex items-center gap-2">
              <Droplets className="w-5 h-5 text-[#C85A32]" /> Hydration Log
            </h2>
            <span className="text-sm font-semibold text-[#3A0805] tabular-nums">
              {(water.totalMl / 1000).toFixed(2)} L
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[250, 500, 750].map((amt) => (
              <button key={amt} type="button" onClick={() => addWater(amt)} className="btn-secondary text-xs py-2.5">
                <Plus className="w-3.5 h-3.5" /> {amt} ml
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-2 max-h-60 overflow-y-auto pr-1">
            {water.logs.length === 0 ? (
              <p className="text-xs text-[#8F5D57] py-6 text-center">No water entries logged for {date} yet.</p>
            ) : (
              water.logs.map((entry) => (
                <div key={entry._id} className="flex items-center justify-between rounded-xl bg-[#FFF8F3] border border-[#F5C2A9] px-3.5 py-2.5 text-xs">
                  <div>
                    <span className="font-semibold text-[#3A0805] tabular-nums">{entry.amountMl} ml</span>
                    {entry.note && <span className="text-[#8F5D57] ml-2">{entry.note}</span>}
                  </div>
                  <button
                    onClick={() => removeWater(entry._id)}
                    className="text-[#8F5D57] hover:text-[#5C0702] p-1"
                    aria-label="Delete water entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
