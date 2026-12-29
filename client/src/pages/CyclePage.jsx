import { useState, useEffect, useCallback } from 'react';
import { Shield, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { todayKey } from '../lib/format';
import { PageHeader, Badge, EmptyState, LoadingState, Modal, RatingPills } from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';

const SYMPTOMS = ['Cramps', 'Fatigue', 'Headache', 'Bloating', 'Mood changes', 'Breast tenderness', 'Backache', 'Clear / steady'];

export default function CyclePage() {
  const toast = useToast();
  const [data, setData] = useState({ logs: [], privacyNote: '' });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    startDate: todayKey(),
    endDate: '',
    cycleLengthDays: '',
    flowIntensity: 'moderate',
    symptoms: [],
    mood: '',
    energyLevel: 3,
    notes: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/cycle');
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
    try {
      await api.post('/cycle', {
        ...form,
        endDate: form.endDate || null,
        cycleLengthDays: form.cycleLengthDays ? Number(form.cycleLengthDays) : null,
      });
      toast.success('Private cycle log saved.');
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/cycle/${id}`);
      toast.success('Entry deleted.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading && !data.logs.length) return <LoadingState message="Loading private cycle log..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menstrual Cycle (Private)"
        subtitle="Optional private journal kept separate from your general dashboard."
        badge={<Badge tone="neutral"><Shield className="w-3 h-3" /> Private</Badge>}
        action={
          <button onClick={() => setModalOpen(true)} className="btn-primary text-xs">
            <Plus className="w-3.5 h-3.5" /> Log Entry
          </button>
        }
      />

      <div className="rounded-2xl bg-[#FFE6D8] border border-[#F5C2A9] p-4 text-xs text-[#5C2A25] flex items-start gap-2.5">
        <Shield className="w-4 h-4 text-[#5C0702] shrink-0 mt-0.5" />
        <span>
          {data.privacyNote ||
            'Stored strictly for your private reference only, separate from general dashboard sharing. FitFlow does not make medical predictions or diagnose conditions.'}
        </span>
      </div>

      {data.logs.length === 0 ? (
        <EmptyState
          icon={Shield}
          title="No private cycle entries yet"
          description="Record period dates, symptoms, mood, and energy levels only if you wish."
          action={<button onClick={() => setModalOpen(true)} className="btn-primary text-xs">Add First Entry</button>}
        />
      ) : (
        <div className="space-y-3">
          {data.logs.map((l) => (
            <div key={l._id} className="card-surface p-5 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm text-[#3A0805]">
                    {l.startDate}{l.endDate ? ` → ${l.endDate}` : ''}
                  </span>
                  <Badge tone="sand">{l.flowIntensity}</Badge>
                  {l.cycleLengthDays && <Badge tone="neutral">{l.cycleLengthDays} days</Badge>}
                  <Badge tone="sage">Energy {l.energyLevel}/5</Badge>
                </div>
                {l.symptoms?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {l.symptoms.map((s) => <span key={s} className="text-[11px] bg-[#FFE4D6] px-2 py-0.5 rounded-full text-[#5C2A25]">{s}</span>)}
                  </div>
                )}
                {(l.mood || l.notes) && (
                  <p className="text-xs text-[#74443F] mt-1.5">
                    {l.mood ? `Mood: ${l.mood}` : ''}{l.mood && l.notes ? ' • ' : ''}{l.notes}
                  </p>
                )}
              </div>
              <button onClick={() => handleDelete(l._id)} className="p-1.5 text-[#8F5D57] hover:text-[#5C0702]">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Private Cycle Entry">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Period start date</label>
              <input type="date" required className="input-field" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Period end date (opt.)</label>
              <input type="date" className="input-field" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Cycle length (days, opt.)</label>
              <input type="number" min="15" max="90" className="input-field" value={form.cycleLengthDays} onChange={(e) => setForm({ ...form, cycleLengthDays: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Flow intensity</label>
              <select className="input-field" value={form.flowIntensity} onChange={(e) => setForm({ ...form, flowIntensity: e.target.value })}>
                <option value="unspecified">Unspecified</option>
                <option value="spotting">Spotting</option>
                <option value="light">Light</option>
                <option value="moderate">Moderate</option>
                <option value="heavy">Heavy</option>
              </select>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#3A0805] mb-1.5">Symptoms</div>
            <div className="flex flex-wrap gap-1.5">
              {SYMPTOMS.map((s) => {
                const active = form.symptoms.includes(s);
                return (
                  <button
                    type="button"
                    key={s}
                    onClick={() => setForm((p) => ({ ...p, symptoms: active ? p.symptoms.filter((x) => x !== s) : [...p.symptoms, s] }))}
                    className={`px-3 py-1 rounded-full text-xs border ${active ? 'bg-[#5C0702] border-[#5C0702] text-white' : 'bg-[#FFF8F3] border-[#F4BC9F] text-[#5C2A25]'}`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Energy level</label>
            <RatingPills value={form.energyLevel} onChange={(v) => setForm({ ...form, energyLevel: v })} labels={['Low', 'Soft', 'Okay', 'Good', 'High']} />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3A0805] mb-1">Mood (optional)</label>
            <input className="input-field" value={form.mood} onChange={(e) => setForm({ ...form, mood: e.target.value })} placeholder="e.g., Calm, reflective, tired" />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3A0805] mb-1">Private notes</label>
            <textarea rows={2} className="input-field" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Private Entry</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
