import { useState, useEffect, useCallback } from 'react';
import {
  Dumbbell,
  Plus,
  Trash2,
  Play,
  Trophy,
  Calendar,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { api } from '../lib/api';
import { todayKey, EXERCISE_CATEGORIES, WEEKDAYS } from '../lib/format';
import { PageHeader, Modal, Badge, EmptyState, LoadingState } from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';

export default function WorkoutsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('history'); // 'history' | 'routines' | 'records' | 'library'
  const [loading, setLoading] = useState(true);
  const [routines, setRoutines] = useState([]);
  const [logs, setLogs] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [records, setRecords] = useState({ personalRecords: [], progression: {} });
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedProgressionKey, setSelectedProgressionKey] = useState('');

  const [routineModal, setRoutineModal] = useState(false);
  const [logModal, setLogModal] = useState(false);

  const [newRoutine, setNewRoutine] = useState({
    name: '',
    description: '',
    scheduledDays: ['Mon', 'Thu'],
    estimatedDurationMin: 45,
    exercises: [],
  });

  const [newLog, setNewLog] = useState({
    date: todayKey(),
    workoutId: null,
    title: '',
    durationMin: 45,
    perceivedEffort: 7,
    notes: '',
    exercises: [
      {
        exerciseName: 'Barbell Bench Press',
        category: 'Chest',
        sets: [{ setNumber: 1, reps: 10, weightKg: 40, restSeconds: 90, completed: true }],
      },
    ],
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, lRes, eRes, pRes] = await Promise.all([
        api.get('/workouts'),
        api.get('/workout-logs'),
        api.get('/exercises'),
        api.get('/workout-logs/records'),
      ]);
      setRoutines(rRes.workouts || []);
      setLogs(lRes.logs || []);
      setExercises(eRes.exercises || []);
      setRecords(pRes);
      const progKeys = Object.keys(pRes.progression || {});
      if (progKeys.length && !selectedProgressionKey) setSelectedProgressionKey(progKeys[0]);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast, selectedProgressionKey]);

  useEffect(() => {
    load();
  }, [load]);

  const startFromRoutine = (routine) => {
    setNewLog({
      date: todayKey(),
      workoutId: routine._id,
      title: routine.name,
      durationMin: routine.estimatedDurationMin || 45,
      perceivedEffort: 7,
      notes: '',
      exercises: (routine.exercises || []).map((ex) => ({
        exerciseId: ex.exerciseId,
        exerciseName: ex.exerciseName,
        category: ex.category,
        sets: Array.from({ length: ex.targetSets || 3 }).map((_, idx) => ({
          setNumber: idx + 1,
          reps: Number.parseInt(ex.targetReps, 10) || 10,
          weightKg: ex.targetWeightKg || 0,
          restSeconds: ex.restSeconds || 90,
          completed: true,
        })),
      })),
    });
    setLogModal(true);
  };

  const addExerciseToRoutine = (ex) => {
    setNewRoutine((prev) => ({
      ...prev,
      exercises: [
        ...prev.exercises,
        {
          exerciseId: ex._id,
          exerciseName: ex.name,
          category: ex.category,
          targetSets: 3,
          targetReps: '10',
          targetWeightKg: 0,
          restSeconds: 90,
        },
      ],
    }));
  };

  const saveRoutine = async (e) => {
    e.preventDefault();
    try {
      await api.post('/workouts', newRoutine);
      toast.success('Workout routine created.');
      setRoutineModal(false);
      setNewRoutine({ name: '', description: '', scheduledDays: ['Mon', 'Thu'], estimatedDurationMin: 45, exercises: [] });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteRoutine = async (id) => {
    try {
      await api.delete(`/workouts/${id}`);
      toast.success('Routine deleted.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveWorkoutLog = async (e) => {
    e.preventDefault();
    try {
      await api.post('/workout-logs', {
        ...newLog,
        durationMin: Number(newLog.durationMin),
        perceivedEffort: Number(newLog.perceivedEffort),
        exercises: newLog.exercises.map((ex) => ({
          ...ex,
          sets: ex.sets.map((s, i) => ({
            setNumber: i + 1,
            reps: Number(s.reps) || 0,
            weightKg: Number(s.weightKg) || 0,
            restSeconds: Number(s.restSeconds) || 90,
            completed: true,
          })),
        })),
      });
      toast.success('Workout session logged!');
      setLogModal(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteWorkoutLog = async (id) => {
    try {
      await api.delete(`/workout-logs/${id}`);
      toast.success('Workout log removed.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const filteredExercises =
    selectedCategory === 'All' ? exercises : exercises.filter((ex) => ex.category === selectedCategory);

  if (loading && !logs.length && !routines.length) return <LoadingState message="Loading workout workspace..." />;

  const progressionData = selectedProgressionKey ? records.progression?.[selectedProgressionKey] || [] : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workout Tracker"
        subtitle="Manage routines, log sets/reps/weights/rest, and monitor personal records & progressive overload."
        action={
          <>
            <button onClick={() => setRoutineModal(true)} className="btn-secondary text-xs">
              <Plus className="w-3.5 h-3.5" /> New Routine
            </button>
            <button onClick={() => setLogModal(true)} className="btn-primary text-xs">
              <Plus className="w-3.5 h-3.5" /> Log Workout
            </button>
          </>
        }
      />

      {/* Weekly Workout Schedule */}
      <div className="card-surface p-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8F5D57] mb-3">
          <Calendar className="w-3.5 h-3.5 text-[#5C0702]" /> Weekly Workout Schedule
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {WEEKDAYS.map((day) => {
            const planned = routines.filter((r) => (r.scheduledDays || []).includes(day));
            return (
              <div key={day} className="rounded-xl bg-[#FFF8F3] border border-[#F5C2A9] p-3 min-h-[78px]">
                <div className="text-xs font-semibold text-[#5C0702] mb-1.5">{day}</div>
                {planned.length === 0 ? (
                  <span className="text-[11px] text-[#9E6D66]">Rest / Flexible</span>
                ) : (
                  <div className="space-y-1">
                    {planned.map((p) => (
                      <div key={p._id} className="text-[11px] font-medium text-[#3A0805] bg-[#FFD0B8] rounded-md px-2 py-1 truncate">
                        {p.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'history', label: `History (${logs.length})` },
          { id: 'routines', label: `Routines (${routines.length})` },
          { id: 'records', label: `PRs & Overload (${records.personalRecords?.length || 0})` },
          { id: 'library', label: `Exercise Library (${exercises.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-medium border transition ${
              tab === t.id
                ? 'bg-[#5C0702] text-white border-[#5C0702]'
                : 'bg-white text-[#5C2A25] border-[#F5C2A9] hover:bg-[#FFE6D8]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* History Tab */}
      {tab === 'history' && (
        <div className="space-y-3">
          {logs.length === 0 ? (
            <EmptyState
              icon={Dumbbell}
              title="No workouts logged yet"
              description="Record your first session with sets, reps, weight, and rest periods to track volume and personal records."
              action={<button onClick={() => setLogModal(true)} className="btn-primary text-xs">Log First Workout</button>}
            />
          ) : (
            logs.map((log) => (
              <div key={log._id} className="card-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-semibold text-[#3A0805] font-sans">{log.title}</h3>
                      <Badge tone="sage">{log.date}</Badge>
                      <Badge tone="neutral">{log.durationMin} min</Badge>
                      <Badge tone="sand">{(log.totalVolumeKg || 0).toLocaleString()} kg vol</Badge>
                    </div>
                    {log.notes && <p className="text-xs text-[#74443F] mt-1">{log.notes}</p>}
                  </div>
                  <button
                    onClick={() => deleteWorkoutLog(log._id)}
                    className="p-1.5 rounded-lg text-[#8F5D57] hover:bg-[#FFE2D6] hover:text-[#5C0702]"
                    aria-label="Delete workout log"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mt-4">
                  {(log.exercises || []).map((ex, i) => (
                    <div key={i} className="rounded-xl bg-[#FFF8F3] border border-[#F8D3BF] p-3 text-xs">
                      <div className="font-semibold text-[#3A0805] mb-1">{ex.exerciseName}</div>
                      <div className="space-y-0.5 text-[#74443F] tabular-nums">
                        {(ex.sets || []).map((s, si) => (
                          <div key={si}>
                            Set {s.setNumber}: {s.weightKg} kg × {s.reps} reps • {s.restSeconds}s rest
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Routines Tab */}
      {tab === 'routines' && (
        <div className="grid md:grid-cols-2 gap-4">
          {routines.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyState
                icon={Dumbbell}
                title="No routines created yet"
                description="Build reusable workout routines and schedule them across your week."
                action={<button onClick={() => setRoutineModal(true)} className="btn-primary text-xs">Create Routine</button>}
              />
            </div>
          ) : (
            routines.map((r) => (
              <div key={r._id} className="card-surface p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-[#3A0805] font-sans">{r.name}</h3>
                      {r.description && <p className="text-xs text-[#74443F] mt-0.5">{r.description}</p>}
                    </div>
                    <button onClick={() => deleteRoutine(r._id)} className="p-1.5 text-[#8F5D57] hover:text-[#5C0702]">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {(r.scheduledDays || []).map((d) => <Badge key={d} tone="sage">{d}</Badge>)}
                    <Badge tone="neutral">{r.estimatedDurationMin} min</Badge>
                  </div>
                  <ul className="mt-3 space-y-1 text-xs text-[#5C2A25]">
                    {(r.exercises || []).map((ex, idx) => (
                      <li key={idx} className="flex justify-between border-b border-[#FADCC9] py-1 last:border-0">
                        <span>{ex.exerciseName}</span>
                        <span className="text-[#8F5D57] tabular-nums">{ex.targetSets} × {ex.targetReps} ({ex.restSeconds}s)</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button onClick={() => startFromRoutine(r)} className="btn-primary text-xs w-full">
                  <Play className="w-3.5 h-3.5" /> Log This Routine
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* PRs & Progressive Overload Tab */}
      {tab === 'records' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 card-surface p-5">
            <h3 className="text-sm font-semibold text-[#3A0805] flex items-center gap-2 mb-3">
              <Trophy className="w-4 h-4 text-[#E07A50]" /> Personal Records (Est. 1RM)
            </h3>
            {records.personalRecords?.length ? (
              <div className="divide-y divide-[#FADCC9]">
                {records.personalRecords.map((pr) => (
                  <button
                    key={pr.exerciseName}
                    onClick={() => setSelectedProgressionKey(pr.exerciseName.toLowerCase())}
                    className="w-full text-left py-2.5 flex items-center justify-between hover:bg-[#FFEFE5] px-2 rounded-lg transition"
                  >
                    <div>
                      <div className="text-sm font-medium text-[#3A0805]">{pr.exerciseName}</div>
                      <div className="text-[11px] text-[#8F5D57]">{pr.category} • {pr.date}</div>
                    </div>
                    <div className="text-right text-xs tabular-nums">
                      <div className="font-semibold text-[#5C0702]">{pr.weightKg} kg × {pr.reps}</div>
                      <div className="text-[#8F5D57]">Est 1RM: {pr.est1RM} kg</div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#8F5D57] py-6">Log weighted strength sessions to see personal records.</p>
            )}
          </div>

          <div className="lg:col-span-7 card-surface p-5">
            <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
              <h3 className="text-sm font-semibold text-[#3A0805] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#5C0702]" /> Progressive Overload Trend
              </h3>
              {Object.keys(records.progression || {}).length > 0 && (
                <select
                  className="input-field py-1.5 text-xs w-auto"
                  value={selectedProgressionKey}
                  onChange={(e) => setSelectedProgressionKey(e.target.value)}
                >
                  {Object.keys(records.progression).map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              )}
            </div>
            {progressionData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={progressionData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F8D3BF" />
                    <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 11, fill: '#8F5D57' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#8F5D57' }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="est1RM" name="Est. 1RM (kg)" stroke="#5C0702" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="maxWeightKg" name="Max Weight (kg)" stroke="#E07A50" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-[#8F5D57]">
                Select an exercise after logging workouts to view estimated 1RM and load trends.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Exercise Library Tab */}
      {tab === 'library' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {['All', ...EXERCISE_CATEGORIES].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                  selectedCategory === cat
                    ? 'bg-[#5C0702] border-[#5C0702] text-white'
                    : 'bg-white border-[#F5C2A9] text-[#5C2A25] hover:bg-[#FFE4D6]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredExercises.map((ex) => (
              <div key={ex._id} className="card-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-medium text-sm text-[#3A0805]">{ex.name}</div>
                  <Badge tone="sage">{ex.category}</Badge>
                </div>
                <div className="text-xs text-[#8F5D57] mt-1">
                  Equipment: {ex.equipment}
                  {ex.muscleGroups?.length ? ` • ${ex.muscleGroups.join(', ')}` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Routine Modal */}
      <Modal open={routineModal} onClose={() => setRoutineModal(false)} title="Create Workout Routine" size="lg">
        <form onSubmit={saveRoutine} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Routine name</label>
              <input required className="input-field" value={newRoutine.name} onChange={(e) => setNewRoutine({ ...newRoutine, name: e.target.value })} placeholder="e.g., Full Body A" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Est. duration (min)</label>
              <input type="number" min="5" className="input-field" value={newRoutine.estimatedDurationMin} onChange={(e) => setNewRoutine({ ...newRoutine, estimatedDurationMin: Number(e.target.value) })} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Description (optional)</label>
              <input className="input-field" value={newRoutine.description} onChange={(e) => setNewRoutine({ ...newRoutine, description: e.target.value })} />
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#3A0805] mb-1.5">Scheduled days</div>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => {
                const active = newRoutine.scheduledDays.includes(day);
                return (
                  <button
                    type="button"
                    key={day}
                    onClick={() =>
                      setNewRoutine((p) => ({
                        ...p,
                        scheduledDays: active ? p.scheduledDays.filter((d) => d !== day) : [...p.scheduledDays, day],
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                      active ? 'bg-[#5C0702] text-white border-[#5C0702]' : 'bg-[#FFF8F3] border-[#F4BC9F] text-[#5C2A25]'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#3A0805] mb-1.5">Add exercises from library</div>
            <select
              className="input-field"
              defaultValue=""
              onChange={(e) => {
                const ex = exercises.find((x) => x._id === e.target.value);
                if (ex) addExerciseToRoutine(ex);
                e.target.value = '';
              }}
            >
              <option value="">+ Choose an exercise to add...</option>
              {exercises.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  [{ex.category}] {ex.name}
                </option>
              ))}
            </select>
          </div>

          {newRoutine.exercises.length > 0 && (
            <div className="space-y-2">
              {newRoutine.exercises.map((ex, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-[#FFF8F3] border border-[#F5C2A9] rounded-xl p-2.5 text-xs">
                  <span className="col-span-4 font-medium truncate">{ex.exerciseName}</span>
                  <input type="number" min="1" className="col-span-2 input-field py-1 px-2 text-xs" placeholder="Sets" value={ex.targetSets} onChange={(e) => {
                    const copy = [...newRoutine.exercises]; copy[idx].targetSets = Number(e.target.value); setNewRoutine({ ...newRoutine, exercises: copy });
                  }} />
                  <input className="col-span-2 input-field py-1 px-2 text-xs" placeholder="Reps" value={ex.targetReps} onChange={(e) => {
                    const copy = [...newRoutine.exercises]; copy[idx].targetReps = e.target.value; setNewRoutine({ ...newRoutine, exercises: copy });
                  }} />
                  <input type="number" min="0" className="col-span-3 input-field py-1 px-2 text-xs" placeholder="Rest (s)" value={ex.restSeconds} onChange={(e) => {
                    const copy = [...newRoutine.exercises]; copy[idx].restSeconds = Number(e.target.value); setNewRoutine({ ...newRoutine, exercises: copy });
                  }} />
                  <button type="button" onClick={() => setNewRoutine({ ...newRoutine, exercises: newRoutine.exercises.filter((_, i) => i !== idx) })} className="col-span-1 text-[#8F5D57] hover:text-[#5C0702]">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRoutineModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Routine</button>
          </div>
        </form>
      </Modal>

      {/* Log Workout Modal */}
      <Modal open={logModal} onClose={() => setLogModal(false)} title="Log Workout Session" size="lg">
        <form onSubmit={saveWorkoutLog} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Session title</label>
              <input required className="input-field" value={newLog.title} onChange={(e) => setNewLog({ ...newLog, title: e.target.value })} placeholder="e.g., Upper Body Strength" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Date</label>
              <input type="date" className="input-field" value={newLog.date} onChange={(e) => setNewLog({ ...newLog, date: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Duration (min)</label>
              <input type="number" min="1" required className="input-field" value={newLog.durationMin} onChange={(e) => setNewLog({ ...newLog, durationMin: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Effort (1–10)</label>
              <input type="number" min="1" max="10" className="input-field" value={newLog.perceivedEffort} onChange={(e) => setNewLog({ ...newLog, perceivedEffort: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Add exercise</label>
              <select
                className="input-field"
                defaultValue=""
                onChange={(e) => {
                  const ex = exercises.find((x) => x._id === e.target.value);
                  if (ex) {
                    setNewLog((p) => ({
                      ...p,
                      exercises: [
                        ...p.exercises,
                        {
                          exerciseId: ex._id,
                          exerciseName: ex.name,
                          category: ex.category,
                          sets: [{ setNumber: 1, reps: 10, weightKg: 0, restSeconds: 90, completed: true }],
                        },
                      ],
                    }));
                  }
                  e.target.value = '';
                }}
              >
                <option value="">+ Add...</option>
                {exercises.map((ex) => (
                  <option key={ex._id} value={ex._id}>[{ex.category}] {ex.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {newLog.exercises.map((ex, eIdx) => (
              <div key={eIdx} className="rounded-2xl bg-[#FFF8F3] border border-[#F5C2A9] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-[#3A0805]">{ex.exerciseName}</div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="text-xs text-[#5C0702] hover:underline"
                      onClick={() => {
                        const copy = [...newLog.exercises];
                        const last = copy[eIdx].sets[copy[eIdx].sets.length - 1] || { reps: 10, weightKg: 0, restSeconds: 90 };
                        copy[eIdx].sets.push({ setNumber: copy[eIdx].sets.length + 1, reps: last.reps, weightKg: last.weightKg, restSeconds: last.restSeconds, completed: true });
                        setNewLog({ ...newLog, exercises: copy });
                      }}
                    >
                      + Set
                    </button>
                    <button type="button" onClick={() => setNewLog({ ...newLog, exercises: newLog.exercises.filter((_, i) => i !== eIdx) })} className="text-[#8F5D57] hover:text-[#5C0702]">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-12 gap-2 text-[10px] uppercase text-[#8F5D57] px-1">
                  <span className="col-span-2">Set</span>
                  <span className="col-span-3">Weight (kg)</span>
                  <span className="col-span-3">Reps</span>
                  <span className="col-span-3">Rest (s)</span>
                  <span className="col-span-1" />
                </div>
                {ex.sets.map((s, sIdx) => (
                  <div key={sIdx} className="grid grid-cols-12 gap-2 items-center">
                    <span className="col-span-2 text-xs font-medium text-[#5C2A25] pl-1">#{sIdx + 1}</span>
                    <input type="number" step="0.5" min="0" className="col-span-3 input-field py-1.5 text-xs" value={s.weightKg} onChange={(e) => {
                      const copy = [...newLog.exercises]; copy[eIdx].sets[sIdx].weightKg = e.target.value; setNewLog({ ...newLog, exercises: copy });
                    }} />
                    <input type="number" min="0" className="col-span-3 input-field py-1.5 text-xs" value={s.reps} onChange={(e) => {
                      const copy = [...newLog.exercises]; copy[eIdx].sets[sIdx].reps = e.target.value; setNewLog({ ...newLog, exercises: copy });
                    }} />
                    <input type="number" min="0" className="col-span-3 input-field py-1.5 text-xs" value={s.restSeconds} onChange={(e) => {
                      const copy = [...newLog.exercises]; copy[eIdx].sets[sIdx].restSeconds = e.target.value; setNewLog({ ...newLog, exercises: copy });
                    }} />
                    <button type="button" onClick={() => {
                      const copy = [...newLog.exercises]; copy[eIdx].sets = copy[eIdx].sets.filter((_, i) => i !== sIdx); setNewLog({ ...newLog, exercises: copy });
                    }} className="col-span-1 text-[#8F5D57] hover:text-[#5C0702]">
                      ×
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#3A0805] mb-1">Session notes</label>
            <textarea rows={2} className="input-field" value={newLog.notes} onChange={(e) => setNewLog({ ...newLog, notes: e.target.value })} placeholder="How did the session feel?" />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLogModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Workout</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
