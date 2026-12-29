import { useState, useEffect, useCallback } from 'react';
import { Footprints, Plus, Trash2, Info } from 'lucide-react';
import { api } from '../lib/api';
import { todayKey } from '../lib/format';
import { PageHeader, StatCard, Modal, Badge, EmptyState, LoadingState } from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';

const ACTIVITY_TYPES = [
  { id: 'steps', label: 'Steps' },
  { id: 'walking', label: 'Walking' },
  { id: 'running', label: 'Running' },
  { id: 'cycling', label: 'Cycling' },
  { id: 'swimming', label: 'Swimming' },
  { id: 'cardio', label: 'Cardio' },
  { id: 'sports', label: 'Sports' },
  { id: 'yoga', label: 'Yoga' },
  { id: 'other', label: 'Other' },
];

export default function ActivityPage() {
  const toast = useToast();
  const [date, setDate] = useState(todayKey());
  const [data, setData] = useState({ logs: [], summary: { steps: 0, distanceKm: 0, durationMin: 0, cardioMin: 0, estimatedCaloriesBurned: 0 } });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    date: todayKey(),
    activityType: 'walking',
    activityName: 'Evening Walk',
    durationMin: 30,
    distanceKm: 2.5,
    steps: 3200,
    estimatedCaloriesBurned: 140,
    notes: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/activities?date=${date}`);
      setData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [date, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/activities', {
        ...form,
        date: form.date || date,
        durationMin: Number(form.durationMin) || 0,
        distanceKm: Number(form.distanceKm) || 0,
        steps: Number(form.steps) || 0,
        estimatedCaloriesBurned: Number(form.estimatedCaloriesBurned) || 0,
      });
      toast.success('Activity logged.');
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/activities/${id}`);
      toast.success('Activity deleted.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading && !data.logs.length) return <LoadingState message="Loading activity log..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity Tracker"
        subtitle="Track daily steps, walking, running, cycling, swimming, sports, and active minutes."
        action={
          <>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field py-2 text-xs w-auto" />
            <button onClick={() => { setForm({ ...form, date }); setModalOpen(true); }} className="btn-primary text-xs">
              <Plus className="w-3.5 h-3.5" /> Log Activity
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Steps" value={data.summary.steps.toLocaleString()} icon={Footprints} accent="sage" />
        <StatCard label="Distance" value={data.summary.distanceKm} unit="km" accent="sand" />
        <StatCard label="Active Minutes" value={data.summary.durationMin} unit="min" sublabel={`Cardio: ${data.summary.cardioMin} min`} accent="slate" />
        <StatCard label="Est. Burn (Ref Only)" value={data.summary.estimatedCaloriesBurned} unit="kcal" sublabel="Not added to food target" accent="terra" />
      </div>

      <div className="rounded-2xl bg-[#FFE6D8] border border-[#F5C2A9] px-4 py-3 text-xs text-[#5C2A25] flex items-start gap-2">
        <Info className="w-4 h-4 text-[#5C0702] shrink-0 mt-0.5" />
        <span>
          Estimated activity calories are displayed strictly as informational movement metrics and are{' '}
          <strong>not double-counted</strong> back into your daily nutrition calorie target (since your TDEE activity factor
          already accounts for typical weekly activity).
        </span>
      </div>

      {data.logs.length === 0 ? (
        <EmptyState
          icon={Footprints}
          title={`No activities logged for ${date}`}
          description="Record steps, walks, runs, cycling, swimming, yoga, or sports manually."
          action={<button onClick={() => { setForm({ ...form, date }); setModalOpen(true); }} className="btn-primary text-xs">Add Activity</button>}
        />
      ) : (
        <div className="card-surface divide-y divide-[#FADCC9]">
          {data.logs.map((log) => (
            <div key={log._id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm text-[#3A0805]">{log.activityName}</span>
                  <Badge tone="sage">{log.activityType}</Badge>
                  {log.isCardio && <Badge tone="terra">Cardio</Badge>}
                </div>
                {log.notes && <p className="text-xs text-[#8F5D57] mt-1">{log.notes}</p>}
              </div>
              <div className="flex items-center gap-4 text-xs tabular-nums">
                {log.durationMin > 0 && <span><strong>{log.durationMin}</strong> min</span>}
                {log.distanceKm > 0 && <span><strong>{log.distanceKm}</strong> km</span>}
                {log.steps > 0 && <span><strong>{log.steps.toLocaleString()}</strong> steps</span>}
                {log.estimatedCaloriesBurned > 0 && <span className="text-[#8F5D57]">~{log.estimatedCaloriesBurned} kcal ref</span>}
                <button onClick={() => handleDelete(log._id)} className="p-1.5 rounded-lg text-[#8F5D57] hover:bg-[#FFE2D6] hover:text-[#5C0702]">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Daily Activity">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Activity type</label>
              <select className="input-field" value={form.activityType} onChange={(e) => setForm({ ...form, activityType: e.target.value })}>
                {ACTIVITY_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Date</label>
              <input type="date" className="input-field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Activity name</label>
              <input required className="input-field" value={form.activityName} onChange={(e) => setForm({ ...form, activityName: e.target.value })} placeholder="e.g., Morning park walk" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Duration (minutes)</label>
              <input type="number" min="0" className="input-field" value={form.durationMin} onChange={(e) => setForm({ ...form, durationMin: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Distance (km)</label>
              <input type="number" step="0.1" min="0" className="input-field" value={form.distanceKm} onChange={(e) => setForm({ ...form, distanceKm: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Steps</label>
              <input type="number" min="0" className="input-field" value={form.steps} onChange={(e) => setForm({ ...form, steps: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Est. calories burned (ref only)</label>
              <input type="number" min="0" className="input-field" value={form.estimatedCaloriesBurned} onChange={(e) => setForm({ ...form, estimatedCaloriesBurned: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Notes (optional)</label>
              <input className="input-field" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Activity</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
