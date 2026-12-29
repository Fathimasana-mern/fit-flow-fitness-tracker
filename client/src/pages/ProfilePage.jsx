import { useState, useEffect, useCallback } from 'react';
import { Save, AlertTriangle, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { ACTIVITY_OPTIONS, GOAL_OPTIONS, HEALTH_FLAG_OPTIONS } from '../lib/format';
import { PageHeader, Badge, LoadingState } from '../components/ui/Primitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ProfilePage() {
  const { user, refreshSession } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    age: 26,
    gender: 'prefer_not_to_say',
    heightCm: 170,
    currentWeightKg: 68,
    activityLevel: 'moderately_active',
    healthFlags: [],
    sleepGoalHours: 8,
    typicalBedtime: '23:00',
    typicalWakeTime: '07:00',
  });

  const [goal, setGoal] = useState({
    goalType: 'improve_fitness',
    targetWeightKg: '',
    desiredTimelineWeeks: '',
    fitnessExperience: 'beginner',
    pacePreference: 'moderate',
    primaryFocus: '',
    eligibilityNotices: [],
  });

  const [meta, setMeta] = useState({ estimatedBmr: 0, estimatedTdee: 0 });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/profile');
      if (res.profile) {
        setProfile({
          fullName: res.profile.fullName || user?.fullName || '',
          age: res.profile.age || 26,
          gender: res.profile.gender || 'prefer_not_to_say',
          heightCm: res.profile.heightCm || 170,
          currentWeightKg: res.profile.currentWeightKg || 68,
          activityLevel: res.profile.activityLevel || 'moderately_active',
          healthFlags: res.profile.healthFlags || [],
          sleepGoalHours: res.profile.sleepGoalHours || 8,
          typicalBedtime: res.profile.typicalBedtime || '23:00',
          typicalWakeTime: res.profile.typicalWakeTime || '07:00',
        });
        setMeta({ estimatedBmr: res.profile.estimatedBmr || 0, estimatedTdee: res.profile.estimatedTdee || 0 });
      }
      if (res.goal) {
        setGoal({
          goalType: res.goal.goalType || 'improve_fitness',
          targetWeightKg: res.goal.targetWeightKg ?? '',
          desiredTimelineWeeks: res.goal.desiredTimelineWeeks ?? '',
          fitnessExperience: res.goal.fitnessExperience || 'beginner',
          pacePreference: res.goal.pacePreference || 'moderate',
          primaryFocus: res.goal.primaryFocus || '',
          eligibilityNotices: res.goal.eligibilityNotices || [],
        });
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast, user?.fullName]);

  useEffect(() => {
    load();
  }, [load]);

  const saveProfile = async (recalculateTargets = false) => {
    setSaving(true);
    try {
      await api.put('/profile', {
        ...profile,
        age: Number(profile.age),
        heightCm: Number(profile.heightCm),
        currentWeightKg: Number(profile.currentWeightKg),
        sleepGoalHours: Number(profile.sleepGoalHours),
        recalculateTargets,
      });
      await api.put('/profile/goal', {
        goalType: goal.goalType,
        targetWeightKg: goal.targetWeightKg ? Number(goal.targetWeightKg) : null,
        desiredTimelineWeeks: goal.desiredTimelineWeeks ? Number(goal.desiredTimelineWeeks) : null,
        fitnessExperience: goal.fitnessExperience,
        pacePreference: goal.pacePreference,
        primaryFocus: goal.primaryFocus,
        recalculateTargets,
      });
      await refreshSession();
      toast.success(recalculateTargets ? 'Profile updated & nutrition targets recalculated.' : 'Profile saved.');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading profile..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        subtitle="Manage your personal stats, activity factor, goals, and safety preferences."
        badge={<Badge tone="sage">Est. BMR {meta.estimatedBmr} • TDEE {meta.estimatedTdee} kcal</Badge>}
      />

      {goal.eligibilityNotices?.length > 0 && (
        <div className="rounded-2xl bg-[#FFE2D2] border border-[#F4B494] p-4 space-y-1 text-xs text-[#5C0702]">
          <div className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" /> Safety Eligibility Notice
          </div>
          {goal.eligibilityNotices.map((n, i) => <p key={i}>{n}</p>)}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="card-surface p-6 space-y-4">
          <h2 className="text-lg font-medium text-[#3A0805]">Personal Details</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Full name</label>
              <input className="input-field" value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Age</label>
              <input type="number" className="input-field" value={profile.age} onChange={(e) => setProfile({ ...profile, age: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Calculation reference</label>
              <select className="input-field" value={profile.gender} onChange={(e) => setProfile({ ...profile, gender: e.target.value })}>
                <option value="prefer_not_to_say">Prefer not to say</option>
                <option value="female">Female formula</option>
                <option value="male">Male formula</option>
                <option value="non_binary">Non-binary</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Height (cm)</label>
              <input type="number" className="input-field" value={profile.heightCm} onChange={(e) => setProfile({ ...profile, heightCm: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Current weight (kg)</label>
              <input type="number" step="0.1" className="input-field" value={profile.currentWeightKg} onChange={(e) => setProfile({ ...profile, currentWeightKg: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Activity level</label>
              <select className="input-field" value={profile.activityLevel} onChange={(e) => setProfile({ ...profile, activityLevel: e.target.value })}>
                {ACTIVITY_OPTIONS.map((a) => <option key={a.id} value={a.id}>{a.label} (×{a.factor})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Sleep goal (hrs)</label>
              <input type="number" step="0.5" className="input-field" value={profile.sleepGoalHours} onChange={(e) => setProfile({ ...profile, sleepGoalHours: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-[#3A0805] mb-1">Bedtime</label>
                <input type="time" className="input-field" value={profile.typicalBedtime} onChange={(e) => setProfile({ ...profile, typicalBedtime: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3A0805] mb-1">Wake time</label>
                <input type="time" className="input-field" value={profile.typicalWakeTime} onChange={(e) => setProfile({ ...profile, typicalWakeTime: e.target.value })} />
              </div>
            </div>
          </div>

          <div className="pt-2">
            <div className="text-xs font-medium text-[#3A0805] mb-2">Health safety considerations</div>
            <div className="space-y-1.5">
              {HEALTH_FLAG_OPTIONS.map((opt) => {
                const checked = profile.healthFlags.includes(opt.id);
                return (
                  <label key={opt.id} className="flex items-center gap-2 text-xs text-[#5C2A25] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setProfile((p) => ({
                          ...p,
                          healthFlags: checked ? p.healthFlags.filter((x) => x !== opt.id) : [...p.healthFlags, opt.id],
                        }))
                      }
                      className="accent-[#5C0702]"
                    />
                    {opt.label}
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card-surface p-6 space-y-4">
          <h2 className="text-lg font-medium text-[#3A0805]">Fitness Goals</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Primary goal</label>
              <select className="input-field" value={goal.goalType} onChange={(e) => setGoal({ ...goal, goalType: e.target.value })}>
                {GOAL_OPTIONS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
              </select>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#3A0805] mb-1">Pace preference</label>
                <select className="input-field" value={goal.pacePreference} onChange={(e) => setGoal({ ...goal, pacePreference: e.target.value })}>
                  <option value="gentle">Gentle & gradual</option>
                  <option value="moderate">Moderate & steady</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3A0805] mb-1">Experience</label>
                <select className="input-field" value={goal.fitnessExperience} onChange={(e) => setGoal({ ...goal, fitnessExperience: e.target.value })}>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3A0805] mb-1">Target weight (kg)</label>
                <input type="number" step="0.1" className="input-field" value={goal.targetWeightKg} onChange={(e) => setGoal({ ...goal, targetWeightKg: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3A0805] mb-1">Timeline (weeks)</label>
                <input type="number" className="input-field" value={goal.desiredTimelineWeeks} onChange={(e) => setGoal({ ...goal, desiredTimelineWeeks: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Primary focus note</label>
              <textarea rows={3} className="input-field" value={goal.primaryFocus} onChange={(e) => setGoal({ ...goal, primaryFocus: e.target.value })} />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-3">
            <button onClick={() => saveProfile(false)} disabled={saving} className="btn-secondary">
              <Save className="w-4 h-4" /> Save Changes
            </button>
            <button onClick={() => saveProfile(true)} disabled={saving} className="btn-primary">
              <RefreshCw className="w-4 h-4" /> Save & Recalculate Targets
            </button>
          </div>
          <p className="text-[11px] text-[#8F5D57]">
            Estimated BMR/TDEE are formula-based estimates (Mifflin-St Jeor), not measured metabolic values.
          </p>
        </div>
      </div>
    </div>
  );
}
