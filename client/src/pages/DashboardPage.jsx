import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  Droplets,
  Footprints,
  Dumbbell,
  Moon,
  HeartPulse,
  Plus,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { api } from '../lib/api';
import { todayKey, formatReadableDate, formatShortDate } from '../lib/format';
import { PageHeader, StatCard, ProgressBar, LoadingState, Badge } from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';

const CHART_TOOLTIP = {
  borderRadius: 12,
  border: '1px solid #F5C2A9',
  backgroundColor: '#FFFFFF',
  fontSize: 12,
  color: '#3A0805',
};

export default function DashboardPage() {
  const [date, setDate] = useState(todayKey());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addingWater, setAddingWater] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/dashboard?date=${date}`);
      setData(res);
    } catch (err) {
      toast.error(err.message || 'Could not load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [date, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const quickAddWater = async (ml) => {
    setAddingWater(true);
    try {
      await api.post('/water-logs', { date, amountMl: ml, note: 'Quick log from dashboard' });
      toast.success(`Added ${ml} ml water.`);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAddingWater(false);
    }
  };

  if (loading && !data) return <LoadingState message="Preparing today's overview..." />;
  if (!data) return null;

  const { daily, target, weekly, user } = data;
  const firstName = (user?.fullName || 'there').split(' ')[0];
  const calTarget = daily.caloriesTarget || 0;
  const proteinTarget = target?.proteinGrams || 0;
  const carbsTarget = target?.carbsGrams || 0;
  const fatTarget = target?.fatGrams || 0;
  const fibreTarget = target?.fibreGrams || 25;
  const waterTarget = target?.waterMl || 2500;
  const stepGoal = user?.stepGoal || 8000;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Good day, ${firstName}`}
        subtitle={formatReadableDate(date)}
        badge={data.isDemo ? <Badge tone="sand">Demo Data</Badge> : null}
        action={
          <>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input-field py-2 text-xs w-auto"
              aria-label="Select dashboard date"
            />
            <button onClick={load} className="btn-secondary py-2 px-3" title="Refresh dashboard">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </>
        }
      />

      {/* A. DAILY SUMMARY */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Calories Consumed"
          value={daily.caloriesConsumed.toLocaleString()}
          unit={calTarget ? `/ ${calTarget.toLocaleString()} kcal` : 'kcal'}
          sublabel={
            calTarget
              ? daily.caloriesRemaining >= 0
                ? `${daily.caloriesRemaining.toLocaleString()} kcal remaining today`
                : `${Math.abs(daily.caloriesRemaining).toLocaleString()} kcal above target`
              : 'Set your calorie target in Nutrition'
          }
          icon={Flame}
          accent="sage"
          progress={calTarget ? { value: daily.caloriesConsumed, max: calTarget, color: '#5C0702' } : undefined}
        />

        <StatCard
          label="Water Intake"
          value={(daily.waterMl / 1000).toFixed(2)}
          unit={`/ ${(waterTarget / 1000).toFixed(2)} L`}
          sublabel={
            <button
              type="button"
              onClick={() => quickAddWater(250)}
              disabled={addingWater}
              className="inline-flex items-center gap-1 text-[#5C0702] hover:underline font-medium"
            >
              <Plus className="w-3 h-3" /> Add 250 ml glass
            </button>
          }
          icon={Droplets}
          accent="slate"
          progress={{ value: daily.waterMl, max: waterTarget, color: '#C85A32' }}
        />

        <StatCard
          label="Daily Steps"
          value={daily.steps.toLocaleString()}
          unit={`/ ${stepGoal.toLocaleString()}`}
          sublabel={`${daily.activeMinutes} active min • ${daily.walkingDistanceKm} km`}
          icon={Footprints}
          accent="sand"
          progress={{ value: daily.steps, max: stepGoal, color: '#E07A50' }}
        />

        <StatCard
          label="Workout Status"
          value={daily.workoutStatus === 'completed' ? 'Completed' : 'Not logged'}
          sublabel={
            daily.workoutCount > 0
              ? `${daily.workoutCount} session(s) • ${daily.workoutDurationMin} min`
              : 'Ready when you are'
          }
          icon={daily.workoutStatus === 'completed' ? CheckCircle2 : Dumbbell}
          accent="terra"
        />
      </section>

      {/* B, C, D — NUTRITION, ACTIVITY, RECOVERY SUMMARIES */}
      <section className="grid lg:grid-cols-12 gap-5">
        {/* Nutrition Summary */}
        <div className="lg:col-span-5 card-surface p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium text-[#3A0805]">Nutrition Summary</h2>
              <Link to="/food-diary" className="text-xs font-medium text-[#5C0702] hover:underline inline-flex items-center gap-1">
                Log Food <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="space-y-4">
              <ProgressBar
                label="Calories"
                value={daily.caloriesConsumed}
                max={calTarget || 2000}
                unit="kcal"
                color="#5C0702"
                showNumbers
              />
              <ProgressBar
                label="Protein"
                value={daily.protein}
                max={proteinTarget || 100}
                unit="g"
                color="#FFA175"
                showNumbers
              />
              <ProgressBar
                label="Carbohydrates"
                value={daily.carbs}
                max={carbsTarget || 220}
                unit="g"
                color="#E07A50"
                showNumbers
              />
              <ProgressBar
                label="Fat"
                value={daily.fat}
                max={fatTarget || 65}
                unit="g"
                color="#5C0702"
                showNumbers
              />
              <ProgressBar
                label="Fibre"
                value={daily.fibre}
                max={fibreTarget}
                unit="g"
                color="#FF8B57"
                showNumbers
              />
              <ProgressBar
                label="Water"
                value={daily.waterMl}
                max={waterTarget}
                unit="ml"
                color="#C85A32"
                showNumbers
              />
            </div>
          </div>
          <p className="text-[11px] text-[#8F5D57] mt-4">
            Activity calories are tracked separately and never double-counted into your daily nutrition target.
          </p>
        </div>

        {/* Activity Summary */}
        <div className="lg:col-span-3 card-surface p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium text-[#3A0805]">Activity</h2>
              <Link to="/activity" className="text-xs font-medium text-[#5C0702] hover:underline">
                Details
              </Link>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Steps', value: daily.steps.toLocaleString() },
                { label: 'Walking / Distance', value: `${daily.walkingDistanceKm} km` },
                { label: 'Active minutes', value: `${daily.activeMinutes} min` },
                { label: 'Workout duration', value: `${daily.workoutDurationMin} min` },
                { label: 'Cardio duration', value: `${daily.cardioMinutes} min` },
                { label: 'Est. burn (ref only)', value: `${daily.estimatedCaloriesBurned} kcal` },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between py-2 border-b border-[#FADCC9] last:border-0 text-sm"
                >
                  <span className="text-[#74443F] text-xs">{row.label}</span>
                  <span className="font-medium text-[#3A0805] tabular-nums">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4 rounded-xl bg-[#FFE6D8] px-3 py-2 text-[11px] text-[#74443F]">
            Habits completed today: <strong className="text-[#3A0805]">{daily.habitsCompleted}/{daily.habitsTotal}</strong>
          </div>
        </div>

        {/* Recovery & Sleep Summary */}
        <div className="lg:col-span-4 card-surface p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium text-[#3A0805]">Sleep & Recovery</h2>
              <Link to="/recovery" className="text-xs font-medium text-[#5C0702] hover:underline">
                Check in
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="rounded-2xl bg-[#FFEBE0] border border-[#F5C7B0] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] text-[#5C0702]">
                  <Moon className="w-3.5 h-3.5" /> Sleep
                </div>
                <div className="text-xl font-semibold text-[#3A0805] mt-1 tabular-nums">
                  {daily.sleepDurationHours != null ? `${daily.sleepDurationHours} hrs` : '—'}
                </div>
                <div className="text-[11px] text-[#74443F]">
                  {daily.sleepQuality ? `Quality ${daily.sleepQuality}/5` : 'Not logged'}
                </div>
              </div>

              <div className="rounded-2xl bg-[#FFD0B8] border border-[#F5C2A9] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] text-[#5C0702]">
                  <HeartPulse className="w-3.5 h-3.5" /> Recovery
                </div>
                <div className="text-xl font-semibold text-[#3A0805] mt-1 tabular-nums">
                  {daily.recovery ? `${daily.recovery.overallFeeling}/5` : '—'}
                </div>
                <div className="text-[11px] text-[#74443F]">
                  {daily.recovery ? (daily.recovery.isRestDay ? 'Rest day' : 'Subjective check-in') : 'Not logged'}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                { label: 'Muscle soreness', val: daily.recovery?.muscleSoreness },
                { label: 'Energy level', val: daily.recovery?.energyLevel },
                { label: 'Fatigue', val: daily.recovery?.fatigue },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between py-1.5 border-b border-[#FADCC9] last:border-0">
                  <span className="text-[#74443F]">{item.label}</span>
                  <span className="font-medium text-[#3A0805]">
                    {item.val != null ? `${item.val} / 5` : 'Not logged'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-[#8F5D57] mt-4">
            Subjective check-ins reflect personal notes, not a medical recovery diagnosis.
          </p>
        </div>
      </section>

      {/* E. WEEKLY OVERVIEW CHARTS */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-medium text-[#3A0805]">Weekly Overview</h2>
            <p className="text-xs text-[#74443F]">Last 7 days ending {formatShortDate(date)}</p>
          </div>
          <Link to="/analytics" className="btn-secondary text-xs py-2">
            Full Analytics <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {/* Weight trend */}
          <div className="card-surface p-5">
            <h3 className="text-sm font-semibold text-[#3A0805] mb-3">Weight Trend (kg)</h3>
            {weekly.weightTrend.length > 0 ? (
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weekly.weightTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                    <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 11, fill: '#8F5D57' }} />
                    <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 11, fill: '#8F5D57' }} width={36} />
                    <Tooltip contentStyle={CHART_TOOLTIP} />
                    <Line type="monotone" dataKey="weightKg" stroke="#5C0702" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-xs text-[#8F5D57] text-center px-4">
                No weight check-ins recorded yet. Log your first entry under Body Measurements.
              </div>
            )}
          </div>

          {/* Calorie consumption */}
          <div className="card-surface p-5">
            <h3 className="text-sm font-semibold text-[#3A0805] mb-3">Calorie Consumption (kcal)</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekly.series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#8F5D57' }} width={40} />
                  <Tooltip contentStyle={CHART_TOOLTIP} />
                  <Bar dataKey="calories" fill="#FFA175" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Protein intake */}
          <div className="card-surface p-5">
            <h3 className="text-sm font-semibold text-[#3A0805] mb-3">Protein Intake (g)</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weekly.series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#8F5D57' }} width={34} />
                  <Tooltip contentStyle={CHART_TOOLTIP} />
                  <Area type="monotone" dataKey="protein" stroke="#5C0702" fill="#FFD0B8" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Workout consistency */}
          <div className="card-surface p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#3A0805]">Workout Minutes</h3>
              <Badge tone="sage">{weekly.workoutsCompleted} logged</Badge>
            </div>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekly.series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#8F5D57' }} width={34} />
                  <Tooltip contentStyle={CHART_TOOLTIP} />
                  <Bar dataKey="workoutMinutes" fill="#9A2B1D" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sleep duration */}
          <div className="card-surface p-5">
            <h3 className="text-sm font-semibold text-[#3A0805] mb-3">Sleep Duration (hrs)</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weekly.series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                  <YAxis domain={[0, 12]} tick={{ fontSize: 11, fill: '#8F5D57' }} width={30} />
                  <Tooltip contentStyle={CHART_TOOLTIP} />
                  <Line type="monotone" dataKey="sleepHours" stroke="#7F1F14" strokeWidth={2.5} connectNulls dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Daily steps */}
          <div className="card-surface p-5">
            <h3 className="text-sm font-semibold text-[#3A0805] mb-3">Daily Steps</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekly.series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#8F5D57' }} width={44} />
                  <Tooltip contentStyle={CHART_TOOLTIP} />
                  <Bar dataKey="steps" fill="#E07A50" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
