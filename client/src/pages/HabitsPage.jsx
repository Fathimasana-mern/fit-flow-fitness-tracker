import { useState, useEffect, useCallback } from 'react';
import { CheckSquare, Plus, Trash2, Flame, Check } from 'lucide-react';
import { api } from '../lib/api';
import { todayKey } from '../lib/format';
import { PageHeader, Badge, EmptyState, LoadingState } from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';

const PRESETS = [
  'Drink water',
  'Read books',
  'Skincare',
  'Meditation',
  'Stretching',
  'Sleep on time',
  'Reduce screen time',
];

export default function HabitsPage() {
  const toast = useToast();
  const [date, setDate] = useState(todayKey());
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Wellness');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/habits?date=${date}`);
      setHabits(res.habits || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [date, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const addHabit = async (customTitle) => {
    const finalTitle = (customTitle ?? title).trim();
    if (!finalTitle) return;
    try {
      await api.post('/habits', { title: finalTitle, category });
      setTitle('');
      toast.success(`Added "${finalTitle}".`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleHabit = async (id) => {
    try {
      await api.post(`/habits/${id}/toggle`, { date });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const removeHabit = async (id) => {
    try {
      await api.delete(`/habits/${id}`);
      toast.success('Habit deleted.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading && !habits.length) return <LoadingState message="Loading habits..." />;

  const completedCount = habits.filter((h) => h.completedToday).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Habits & Streaks"
        subtitle="Build calm, consistent daily routines with gentle streak tracking."
        badge={<Badge tone="sage">{completedCount} / {habits.length} done today</Badge>}
        action={<input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field py-2 text-xs w-auto" />}
      />

      <div className="card-surface p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            className="input-field flex-1"
            placeholder="Create a custom habit (e.g., 10 min sunlight walk)..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addHabit())}
          />
          <select className="input-field sm:w-40" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="Wellness">Wellness</option>
            <option value="Hydration">Hydration</option>
            <option value="Mobility">Mobility</option>
            <option value="Mindfulness">Mindfulness</option>
            <option value="Sleep">Sleep</option>
          </select>
          <button onClick={() => addHabit()} className="btn-primary text-xs shrink-0">
            <Plus className="w-3.5 h-3.5" /> Add Habit
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 items-center">
          <span className="text-[11px] text-[#8F5D57] mr-1">Quick ideas:</span>
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => addHabit(p)}
              className="px-2.5 py-1 rounded-full bg-[#FFE4D6] hover:bg-[#FFC1A3] text-[11px] text-[#3A0805] transition"
            >
              + {p}
            </button>
          ))}
        </div>
      </div>

      {habits.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No habits added yet"
          description="Pick one of the quick ideas above or create your own daily habit."
        />
      ) : (
        <div className="grid sm:grid-cols-2 gap-3.5">
          {habits.map((h) => (
            <div
              key={h._id}
              className={`card-surface p-5 flex items-center justify-between gap-4 transition ${
                h.completedToday ? 'bg-[#FFE8DC] border-[#FFA175]' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => toggleHabit(h._id)}
                className="flex items-center gap-3.5 text-left flex-1 min-w-0"
              >
                <div
                  className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 transition ${
                    h.completedToday
                      ? 'bg-[#5C0702] border-[#5C0702] text-white'
                      : 'bg-white border-[#F0B090]'
                  }`}
                >
                  {h.completedToday && <Check className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className={`text-sm font-medium truncate ${h.completedToday ? 'line-through text-[#6E3E3A]' : 'text-[#3A0805]'}`}>
                    {h.title}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge tone="neutral">{h.category}</Badge>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#7A1F14] font-medium">
                      <Flame className="w-3 h-3" /> {h.streak} day streak
                    </span>
                  </div>
                </div>
              </button>
              <button onClick={() => removeHabit(h._id)} className="p-1.5 text-[#8F5D57] hover:text-[#5C0702]">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
