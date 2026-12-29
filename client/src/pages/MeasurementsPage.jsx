import { useState, useEffect, useCallback } from 'react';
import { Ruler, Plus, Trash2, Upload } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { api, API_ORIGIN } from '../lib/api';
import { todayKey } from '../lib/format';
import { PageHeader, StatCard, Modal, EmptyState, LoadingState, Badge } from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';

export default function MeasurementsPage() {
  const toast = useToast();
  const [data, setData] = useState({ records: [], comparison: { deltas: {} } });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    date: todayKey(),
    weightKg: '',
    heightCm: '',
    waistCm: '',
    hipCm: '',
    chestCm: '',
    armsCm: '',
    thighsCm: '',
    bodyFatPercent: '',
    notes: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/measurements');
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

  const toOptNum = (v) => (v === '' || v == null ? null : Number(v));

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/measurements', {
        date: form.date,
        weightKg: toOptNum(form.weightKg),
        heightCm: toOptNum(form.heightCm),
        waistCm: toOptNum(form.waistCm),
        hipCm: toOptNum(form.hipCm),
        chestCm: toOptNum(form.chestCm),
        armsCm: toOptNum(form.armsCm),
        thighsCm: toOptNum(form.thighsCm),
        bodyFatPercent: toOptNum(form.bodyFatPercent),
        notes: form.notes,
      });
      toast.success('Measurement check-in saved.');
      setModalOpen(false);
      setForm({ date: todayKey(), weightKg: '', heightCm: '', waistCm: '', hipCm: '', chestCm: '', armsCm: '', thighsCm: '', bodyFatPercent: '', notes: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUploadPhoto = async (recordId, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('photo', file);
    try {
      await api.upload(`/measurements/${recordId}/photos`, fd);
      toast.success('Progress photo uploaded.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/measurements/${id}`);
      toast.success('Record removed.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading && !data.records.length) return <LoadingState message="Loading body measurements..." />;

  const latest = data.comparison?.latest;
  const deltas = data.comparison?.deltas || {};
  const formatDelta = (d, unit) => {
    if (d == null) return 'No comparison yet';
    return `${d > 0 ? '+' : ''}${d} ${unit} vs first entry`;
  };

  const weightSeries = [...data.records]
    .reverse()
    .filter((r) => r.weightKg != null)
    .map((r) => ({ date: r.date.slice(5), weightKg: r.weightKg }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Body Measurements"
        subtitle="Track weight, circumferences, optional measured body fat %, and private progress photos."
        action={
          <button onClick={() => setModalOpen(true)} className="btn-primary text-xs">
            <Plus className="w-3.5 h-3.5" /> Add Measurement
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Latest Weight" value={latest?.weightKg ?? '—'} unit="kg" sublabel={formatDelta(deltas.weightKg, 'kg')} icon={Ruler} accent="sage" />
        <StatCard label="Waist" value={latest?.waistCm ?? '—'} unit="cm" sublabel={formatDelta(deltas.waistCm, 'cm')} accent="sand" />
        <StatCard label="Hip" value={latest?.hipCm ?? '—'} unit="cm" sublabel={formatDelta(deltas.hipCm, 'cm')} accent="slate" />
        <StatCard label="Body Fat (opt.)" value={latest?.bodyFatPercent ?? '—'} unit="%" sublabel={formatDelta(deltas.bodyFatPercent, '%')} accent="terra" />
      </div>

      <div className="card-surface p-6">
        <h2 className="text-base font-semibold text-[#3A0805] font-sans mb-4">Weight Trend</h2>
        {weightSeries.length > 0 ? (
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 11, fill: '#8F5D57' }} />
                <Tooltip />
                <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#5C0702" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-48 flex items-center justify-center text-xs text-[#8F5D57]">
            Log your first weight entry to start tracking long-term trends.
          </div>
        )}
      </div>

      {data.records.length === 0 ? (
        <EmptyState
          icon={Ruler}
          title="No measurement entries yet"
          description="Record periodic check-ins to monitor trends and compare progress over time."
          action={<button onClick={() => setModalOpen(true)} className="btn-primary text-xs">Log First Check-in</button>}
        />
      ) : (
        <div className="space-y-3">
          {data.records.map((r) => (
            <div key={r._id} className="card-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-[#3A0805]">{r.date}</span>
                    {r.weightKg != null && <Badge tone="sage">{r.weightKg} kg</Badge>}
                    {r.waistCm != null && <Badge tone="neutral">Waist {r.waistCm} cm</Badge>}
                    {r.hipCm != null && <Badge tone="neutral">Hip {r.hipCm} cm</Badge>}
                    {r.chestCm != null && <Badge tone="neutral">Chest {r.chestCm} cm</Badge>}
                    {r.armsCm != null && <Badge tone="neutral">Arms {r.armsCm} cm</Badge>}
                    {r.thighsCm != null && <Badge tone="neutral">Thighs {r.thighsCm} cm</Badge>}
                    {r.bodyFatPercent != null && <Badge tone="sand">{r.bodyFatPercent}% BF</Badge>}
                  </div>
                  {r.notes && <p className="text-xs text-[#74443F] mt-1.5">{r.notes}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <label className="btn-secondary text-xs py-1.5 px-3 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Photo
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => handleUploadPhoto(r._id, e.target.files?.[0])}
                    />
                  </label>
                  <button onClick={() => handleDelete(r._id)} className="p-1.5 text-[#8F5D57] hover:text-[#5C0702]">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {r.photoUrls?.length > 0 && (
                <div className="flex flex-wrap gap-2.5 mt-3">
                  {r.photoUrls.map((url) => (
                    <img
                      key={url}
                      src={`${API_ORIGIN}${url}`}
                      alt={`Progress check-in ${r.date}`}
                      className="w-24 h-24 object-cover rounded-xl border border-[#F5C2A9]"
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Body Measurements">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="col-span-2 sm:col-span-3">
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Date</label>
              <input type="date" className="input-field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            {[
              { key: 'weightKg', label: 'Weight (kg)' },
              { key: 'heightCm', label: 'Height (cm)' },
              { key: 'waistCm', label: 'Waist (cm)' },
              { key: 'hipCm', label: 'Hip (cm)' },
              { key: 'chestCm', label: 'Chest (cm)' },
              { key: 'armsCm', label: 'Arms (cm)' },
              { key: 'thighsCm', label: 'Thighs (cm)' },
              { key: 'bodyFatPercent', label: 'Body fat % (opt.)' },
            ].map((f) => (
              <div key={f.key}>
                <label className="block text-xs font-medium text-[#3A0805] mb-1">{f.label}</label>
                <input type="number" step="0.1" className="input-field" value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              </div>
            ))}
          </div>
          <div>
            <label className="block text-xs font-medium text-[#3A0805] mb-1">Notes</label>
            <textarea rows={2} className="input-field" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Check-in</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
