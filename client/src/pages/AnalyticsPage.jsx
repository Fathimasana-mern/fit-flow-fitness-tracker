import { useState, useEffect, useCallback } from 'react';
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
  Legend,
} from 'recharts';
import { api } from '../lib/api';
import { PageHeader, StatCard, LoadingState } from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid #F5C2A9',
  backgroundColor: '#FFFFFF',
  fontSize: 12,
};

export default function AnalyticsPage() {
  const toast = useToast();
  const [range, setRange] = useState('7d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/analytics?range=${range}`);
      setData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [range, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) return <LoadingState message="Analyzing your wellness trends..." />;
  if (!data) return null;

  const { summary, daily } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Progress & Analytics"
        subtitle={`Long-term trends from ${data.range.start} to ${data.range.end}`}
        action={
          <div className="flex rounded-xl bg-[#FFDCC9] p-1 border border-[#F4B99B]">
            {[
              { id: '1d', label: 'Daily' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: '90d', label: '90 Days' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setRange(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  range === opt.id ? 'bg-white text-[#3A0805] shadow-sm' : 'text-[#74443F]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Avg Calories" value={summary.avgCalories.toLocaleString()} unit="kcal" sublabel={`Avg protein: ${summary.avgProtein} g`} accent="sage" />
        <StatCard label="Workouts" value={summary.totalWorkouts} unit="sessions" sublabel={`${summary.totalWorkoutMinutes} total min`} accent="terra" />
        <StatCard label="Total Steps" value={summary.totalSteps.toLocaleString()} sublabel={`${summary.habitCompletions} habit check-ins`} accent="sand" />
        <StatCard label="Avg Sleep" value={summary.avgSleepHours || '—'} unit="hrs" sublabel={`Avg energy: ${summary.avgEnergy || '—'}/5`} accent="slate" />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="card-surface p-6">
          <h2 className="text-sm font-semibold text-[#3A0805] font-sans mb-4">Calorie Trend (kcal)</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <YAxis tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area type="monotone" dataKey="calories" name="Calories" stroke="#5C0702" fill="#FFD0B8" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-6">
          <h2 className="text-sm font-semibold text-[#3A0805] font-sans mb-4">Macronutrient Trends (g)</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <YAxis tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="protein" stroke="#5C0702" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="carbs" stroke="#FFA175" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="fat" stroke="#C85A32" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-6">
          <h2 className="text-sm font-semibold text-[#3A0805] font-sans mb-4">Workout Consistency (minutes)</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <YAxis tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="workoutMinutes" name="Workout min" fill="#9A2B1D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-6">
          <h2 className="text-sm font-semibold text-[#3A0805] font-sans mb-4">Steps & Activity Trend</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <YAxis tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="steps" name="Steps" fill="#E07A50" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-6">
          <h2 className="text-sm font-semibold text-[#3A0805] font-sans mb-4">Sleep Duration (hours)</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <YAxis domain={[0, 12]} tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line type="monotone" dataKey="sleepHours" name="Sleep hrs" stroke="#7F1F14" strokeWidth={2.5} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-6">
          <h2 className="text-sm font-semibold text-[#3A0805] font-sans mb-4">Recovery Check-ins (1–5)</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="energy" stroke="#5C0702" strokeWidth={2.5} connectNulls />
                <Line type="monotone" dataKey="soreness" stroke="#FFA175" strokeWidth={2.5} connectNulls />
                <Line type="monotone" dataKey="fatigue" stroke="#C85A32" strokeWidth={2.5} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-6 lg:col-span-2">
          <h2 className="text-sm font-semibold text-[#3A0805] font-sans mb-4">Weight Trend (kg)</h2>
          {daily.some((d) => d.weightKg != null) ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={daily}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                  <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 11, fill: '#8F5D57' }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#5C0702" strokeWidth={2.5} connectNulls dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-40 flex items-center justify-center text-xs text-[#8F5D57]">
              No body weight check-ins recorded in this date window yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
