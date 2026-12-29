import { useState, useEffect, useCallback } from 'react';
import { Moon, Plus, Trash2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import { api } from '../lib/api';
import { todayKey } from '../lib/format';
import { PageHeader, StatCard, Modal, RatingPills, EmptyState, LoadingState, Badge } from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';

export default function SleepPage() {
  const toast = useToast();
  const [range, setRange] = useState(7);
  const [data, setData] = useState({ logs: [], stats: { avgHours: 0, avgQuality: 0, goalHours: 8, entries: 0 } });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    date: todayKey(),
    bedtime: '23:00',
    wakeTime: '07:00',
    quality: 4,
    awakenings: 0,
    notes: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const end = todayKey();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - (range - 1));
      const start = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`;
      const res = await api.get(`/sleep?from=${start}&to=${end}`);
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

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/sleep', { ...form, quality: Number(form.quality), awakenings: Number(form.awakenings) || 0 });
      toast.success('Sleep record saved.');
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/sleep/${id}`);
      toast.success('Sleep entry removed.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading && !data.logs.length) return <LoadingState message="Loading sleep history..." />;

  const chartData = [...data.logs].reverse().map((l) => ({ date: l.date.slice(5), hours: l.durationHours, quality: l.quality }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sleep Tracker"
        subtitle="Record bedtime, wake-up time, sleep quality, and night awakenings."
        action={
          <>
            <select className="input-field py-2 text-xs w-auto" value={range} onChange={(e) => setRange(Number(e.target.value))}>
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
            </select>
            <button onClick={() => setModalOpen(true)} className="btn-primary text-xs">
              <Plus className="w-3.5 h-3.5" /> Log Sleep
            </button>
          </>
        }
      />

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label="Average Sleep" value={data.stats.avgHours || '—'} unit="hrs" icon={Moon} accent="slate" />
        <StatCard label="Average Quality" value={data.stats.avgQuality || '—'} unit="/ 5" accent="sage" />
        <StatCard label="Sleep Goal" value={data.stats.goalHours} unit="hrs / night" sublabel={`${data.stats.entries} night(s) logged`} accent="sand" />
      </div>

      <div className="card-surface p-6">
        <h2 className="text-base font-semibold text-[#3A0805] font-sans mb-4">
          {range === 7 ? 'Weekly' : 'Monthly'} Sleep Duration
        </h2>
        {chartData.length === 0 ? (
          <div className="h-56 flex items-center justify-center text-xs text-[#8F5D57]">
            No sleep logs in this range yet.
          </div>
        ) : (
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <YAxis domain={[0, 12]} tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <Tooltip />
                <ReferenceLine y={data.stats.goalHours} stroke="#5C0702" strokeDasharray="4 4" label={{ value: 'Goal', fontSize: 11, fill: '#5C0702' }} />
                <Bar dataKey="hours" name="Hours slept" fill="#7F1F14" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {data.logs.length === 0 ? (
        <EmptyState
          icon={Moon}
          title="No sleep entries recorded"
          description="Log your bedtime and wake-up time to see sleep duration and quality trends."
          action={<button onClick={() => setModalOpen(true)} className="btn-primary text-xs">Log Last Night</button>}
        />
      ) : (
        <div className="card-surface divide-y divide-[#FADCC9]">
          {data.logs.map((l) => (
            <div key={l._id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm text-[#3A0805]">{l.date}</span>
                  <Badge tone="slate">{l.durationHours} hrs</Badge>
                  <Badge tone="sage">Quality {l.quality}/5</Badge>
                  {l.awakenings > 0 && <Badge tone="neutral">{l.awakenings} awakening(s)</Badge>}
                </div>
                <div className="text-xs text-[#8F5D57] mt-1">
                  {l.bedtime} → {l.wakeTime}{l.notes ? ` • ${l.notes}` : ''}
                </div>
              </div>
              <button onClick={() => handleDelete(l._id)} className="p-1.5 text-[#8F5D57] hover:text-[#5C0702] self-end sm:self-center">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Sleep">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Wake-up date</label>
              <input type="date" required className="input-field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Night awakenings</label>
              <input type="number" min="0" max="30" className="input-field" value={form.awakenings} onChange={(e) => setForm({ ...form, awakenings: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Bedtime</label>
              <input type="time" required className="input-field" value={form.bedtime} onChange={(e) => setForm({ ...form, bedtime: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Wake-up time</label>
              <input type="time" required className="input-field" value={form.wakeTime} onChange={(e) => setForm({ ...form, wakeTime: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3A0805] mb-2">Sleep quality</label>
            <RatingPills value={form.quality} onChange={(v) => setForm({ ...form, quality: v })} labels={['Poor', 'Fair', 'Okay', 'Good', 'Restful']} />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3A0805] mb-1">Notes (optional)</label>
            <textarea rows={2} className="input-field" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Caffeine late, quiet room, woke refreshed..." />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Sleep Log</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
