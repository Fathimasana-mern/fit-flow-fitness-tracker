import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../lib/api';
import { todayKey, formatReadableDate } from '../lib/format';
import { PageHeader, Badge, LoadingState } from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';

export default function CalendarPage() {
  const toast = useToast();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [monthData, setMonthData] = useState({});
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [dayDetails, setDayDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadMonth = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/calendar/month?year=${year}&month=${month}`);
      setMonthData(res.days || {});
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [year, month, toast]);

  const loadDay = useCallback(async (date) => {
    try {
      const res = await api.get(`/calendar/day?date=${date}`);
      setDayDetails(res);
    } catch (err) {
      toast.error(err.message);
    }
  }, [toast]);

  useEffect(() => {
    loadMonth();
  }, [loadMonth]);

  useEffect(() => {
    loadDay(selectedDate);
  }, [selectedDate, loadDay]);

  const shiftMonth = (delta) => {
    const dt = new Date(year, month - 1 + delta, 1);
    setYear(dt.getFullYear());
    setMonth(dt.getMonth() + 1);
  };

  const firstDayOffset = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const monthLabel = new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const cells = [];
  for (let i = 0; i < firstDayOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }

  if (loading && !Object.keys(monthData).length) return <LoadingState message="Loading calendar..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar"
        subtitle="Inspect completed workouts, nutrition logs, sleep, activity, recovery, and habits by date."
        action={
          <div className="flex items-center gap-2">
            <button onClick={() => shiftMonth(-1)} className="btn-secondary p-2" aria-label="Previous month">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold text-[#3A0805] min-w-[140px] text-center">{monthLabel}</span>
            <button onClick={() => shiftMonth(1)} className="btn-secondary p-2" aria-label="Next month">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        }
      />

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 card-surface p-5">
          <div className="grid grid-cols-7 gap-2 mb-2 text-center text-[11px] font-semibold uppercase text-[#8F5D57]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {cells.map((dateKey, idx) => {
              if (!dateKey) return <div key={`empty-${idx}`} />;
              const info = monthData[dateKey];
              const isSelected = dateKey === selectedDate;
              const isToday = dateKey === todayKey();
              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedDate(dateKey)}
                  className={`min-h-[72px] rounded-2xl border p-2 text-left transition flex flex-col justify-between ${
                    isSelected
                      ? 'bg-[#FFD0B8] border-[#5C0702] ring-1 ring-[#5C0702]/30'
                      : isToday
                        ? 'bg-[#FFF4EC] border-[#FFA175]'
                        : 'bg-[#FFF8F3] border-[#F8D3BF] hover:bg-[#FFE6D8]'
                  }`}
                >
                  <span className={`text-xs font-semibold ${isSelected ? 'text-[#5C0702]' : 'text-[#3A0805]'}`}>
                    {Number(dateKey.slice(8))}
                  </span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {info?.workoutCount > 0 && <span className="w-2 h-2 rounded-full bg-[#9A2B1D]" title="Workout logged" />}
                    {info?.foodCount > 0 && <span className="w-2 h-2 rounded-full bg-[#5C0702]" title="Food logged" />}
                    {info?.sleepLogged && <span className="w-2 h-2 rounded-full bg-[#7F1F14]" title="Sleep logged" />}
                    {info?.activityCount > 0 && <span className="w-2 h-2 rounded-full bg-[#E07A50]" title="Activity logged" />}
                    {info?.recoveryLogged && <span className="w-2 h-2 rounded-full bg-[#FFA175]" title="Recovery logged" />}
                    {info?.habitsCompleted > 0 && <span className="w-2 h-2 rounded-full bg-[#B86646]" title="Habits completed" />}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-4 mt-4 pt-3 border-t border-[#F8D3BF] text-[11px] text-[#74443F]">
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#9A2B1D]" /> Workout</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#5C0702]" /> Food</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#7F1F14]" /> Sleep</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#E07A50]" /> Activity</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#FFA175]" /> Recovery</span>
          </div>
        </div>

        <div className="lg:col-span-4 card-surface p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#3A0805] font-sans">Selected Day</h2>
            <p className="text-xs text-[#74443F]">{formatReadableDate(selectedDate)}</p>
          </div>

          {!dayDetails ? (
            <p className="text-xs text-[#8F5D57]">Select any day to view historical records.</p>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="rounded-xl bg-[#FFF8F3] border border-[#F8D3BF] p-3">
                <div className="font-semibold text-[#3A0805] mb-1">Food & Hydration</div>
                <div>{dayDetails.foodLogs.length} item(s) • {Math.round(dayDetails.foodLogs.reduce((s, f) => s + f.totals.calories, 0))} kcal</div>
                <div className="text-[#8F5D57]">Water: {(dayDetails.waterTotalMl / 1000).toFixed(2)} L</div>
              </div>
              <div className="rounded-xl bg-[#FFF8F3] border border-[#F8D3BF] p-3">
                <div className="font-semibold text-[#3A0805] mb-1">Workouts</div>
                {dayDetails.workoutLogs.length ? (
                  dayDetails.workoutLogs.map((w) => (
                    <div key={w._id} className="flex justify-between">
                      <span>{w.title}</span>
                      <Badge tone="terra">{w.durationMin}m</Badge>
                    </div>
                  ))
                ) : <span className="text-[#8F5D57]">No workouts logged</span>}
              </div>
              <div className="rounded-xl bg-[#FFF8F3] border border-[#F8D3BF] p-3">
                <div className="font-semibold text-[#3A0805] mb-1">Activity</div>
                {dayDetails.activityLogs.length ? (
                  <div>
                    {dayDetails.activityLogs.reduce((s, a) => s + (a.steps || 0), 0).toLocaleString()} steps •{' '}
                    {dayDetails.activityLogs.reduce((s, a) => s + (a.durationMin || 0), 0)} min
                  </div>
                ) : <span className="text-[#8F5D57]">No activities logged</span>}
              </div>
              <div className="rounded-xl bg-[#FFF8F3] border border-[#F8D3BF] p-3">
                <div className="font-semibold text-[#3A0805] mb-1">Sleep & Recovery</div>
                <div>
                  Sleep: {dayDetails.sleepLogs.length ? `${dayDetails.sleepLogs.reduce((s, x) => s + x.durationHours, 0)} hrs` : 'Not logged'}
                </div>
                <div>
                  Recovery: {dayDetails.recoveryLog ? `Feeling ${dayDetails.recoveryLog.overallFeeling}/5` : 'Not logged'}
                </div>
              </div>
              <div className="rounded-xl bg-[#FFF8F3] border border-[#F8D3BF] p-3">
                <div className="font-semibold text-[#3A0805] mb-1">Habits Completed</div>
                {dayDetails.habitLogs.length ? (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {dayDetails.habitLogs.map((h) => (
                      <Badge key={h._id} tone="sage">{h.habitId?.title || 'Habit'}</Badge>
                    ))}
                  </div>
                ) : <span className="text-[#8F5D57]">No habits completed</span>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
