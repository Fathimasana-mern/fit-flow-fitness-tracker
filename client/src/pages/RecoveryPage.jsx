import { useState, useEffect, useCallback } from 'react';
import { HeartPulse, Trash2, Info, Save } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { api } from '../lib/api';
import { todayKey } from '../lib/format';
import { PageHeader, RatingPills, Badge, LoadingState } from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';

export default function RecoveryPage() {
  const toast = useToast();
  const [data, setData] = useState({ logs: [], averages: {}, insight: '', disclaimer: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    date: todayKey(),
    muscleSoreness: 2,
    energyLevel: 3,
    fatigue: 2,
    stress: 2,
    overallFeeling: 4,
    isRestDay: false,
    notes: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/recovery');
      setData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/recovery', form);
      toast.success('Recovery check-in saved.');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/recovery/${id}`);
      toast.success('Check-in deleted.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading && !data.logs.length) return <LoadingState message="Loading recovery journal..." />;

  const chartData = [...data.logs].reverse().map((l) => ({
    date: l.date.slice(5),
    Energy: l.energyLevel,
    Soreness: l.muscleSoreness,
    Stress: l.stress,
    Feeling: l.overallFeeling,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recovery Journal"
        subtitle="Track subjective energy, muscle soreness, fatigue, stress, and rest days."
      />

      <div className="rounded-2xl bg-[#FFD0B8] border border-[#FFA175] px-5 py-4 text-xs text-[#3A0805] flex items-start gap-2.5">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#5C0702]" />
        <div className="space-y-1">
          <div className="font-semibold">{data.insight || 'Log check-ins to notice simple patterns.'}</div>
          <div className="text-[#5C0702]">{data.disclaimer || 'Personal notes only — FitFlow does not diagnose recovery status.'}</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <form onSubmit={handleSave} className="lg:col-span-6 card-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-[#3A0805] flex items-center gap-2">
              <HeartPulse className="w-5 h-5 text-[#5C0702]" /> Daily Check-in
            </h2>
            <input type="date" className="input-field py-1.5 text-xs w-auto" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Muscle soreness</label>
            <RatingPills value={form.muscleSoreness} onChange={(v) => setForm({ ...form, muscleSoreness: v })} labels={['None', 'Mild', 'Mod', 'Sore', 'Very']} />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Energy level</label>
            <RatingPills value={form.energyLevel} onChange={(v) => setForm({ ...form, energyLevel: v })} labels={['Low', 'Dull', 'Okay', 'Good', 'High']} />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Fatigue</label>
            <RatingPills value={form.fatigue} onChange={(v) => setForm({ ...form, fatigue: v })} labels={['Fresh', 'Light', 'Mod', 'Tired', 'Heavy']} />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Stress</label>
            <RatingPills value={form.stress} onChange={(v) => setForm({ ...form, stress: v })} labels={['Calm', 'Low', 'Mod', 'High', 'Max']} />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#3A0805] mb-1.5">General recovery feeling</label>
            <RatingPills value={form.overallFeeling} onChange={(v) => setForm({ ...form, overallFeeling: v })} labels={['Low', 'Fair', 'Okay', 'Good', 'Great']} />
          </div>

          <label className="flex items-center gap-2.5 text-xs font-medium text-[#3A0805] cursor-pointer pt-1">
            <input type="checkbox" checked={form.isRestDay} onChange={(e) => setForm({ ...form, isRestDay: e.target.checked })} className="accent-[#5C0702]" />
            Mark this as a planned rest day
          </label>

          <div>
            <label className="block text-xs font-medium text-[#3A0805] mb-1">Journal notes</label>
            <textarea rows={2} className="input-field" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Mobility work, aches, mood, sleep notes..." />
          </div>

          <button type="submit" disabled={saving} className="btn-primary w-full">
            <Save className="w-4 h-4" /> Save Check-in
          </button>
        </form>

        <div className="lg:col-span-6 space-y-5">
          <div className="card-surface p-6">
            <h3 className="text-base font-semibold text-[#3A0805] font-sans mb-4">Subjective Trends</h3>
            {chartData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                    <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: '#8F5D57' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="Energy" stroke="#5C0702" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="Soreness" stroke="#FFA175" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="Stress" stroke="#C85A32" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-56 flex items-center justify-center text-xs text-[#8F5D57]">
                Save check-ins to visualize energy, soreness, and stress trends.
              </div>
            )}
          </div>

          <div className="card-surface divide-y divide-[#FADCC9] max-h-96 overflow-y-auto">
            {data.logs.map((l) => (
              <div key={l._id} className="px-5 py-3.5 flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-xs text-[#3A0805]">{l.date}</span>
                    <Badge tone="sage">Feeling {l.overallFeeling}/5</Badge>
                    {l.isRestDay && <Badge tone="sand">Rest day</Badge>}
                  </div>
                  <div className="text-[11px] text-[#8F5D57] mt-1">
                    Energy {l.energyLevel} • Soreness {l.muscleSoreness} • Fatigue {l.fatigue} • Stress {l.stress}
                  </div>
                  {l.notes && <p className="text-xs text-[#5C2A25] mt-1">{l.notes}</p>}
                </div>
                <button onClick={() => handleDelete(l._id)} className="p-1 text-[#8F5D57] hover:text-[#5C0702]">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
