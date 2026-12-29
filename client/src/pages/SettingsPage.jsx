import { useState } from 'react';
import { Save, Shield, Lock, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/ui/Primitives';

export default function SettingsPage() {
  const { user, refreshSession, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [prefs, setPrefs] = useState({
    fullName: user?.fullName || '',
    dailyStepGoal: user?.preferences?.dailyStepGoal || 8000,
    enableMenstrualTracker: Boolean(user?.preferences?.enableMenstrualTracker),
    unitSystem: user?.preferences?.unitSystem || 'metric',
  });

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);

  const savePreferences = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/auth/preferences', {
        fullName: prefs.fullName,
        dailyStepGoal: Number(prefs.dailyStepGoal),
        enableMenstrualTracker: prefs.enableMenstrualTracker,
        unitSystem: prefs.unitSystem,
      });
      await refreshSession();
      toast.success('Settings saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/change-password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      toast.success('Password updated.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Manage your preferences, privacy modules, and account security." />

      <div className="grid lg:grid-cols-2 gap-5">
        <form onSubmit={savePreferences} className="card-surface p-6 space-y-4">
          <h2 className="text-lg font-medium text-[#3A0805]">Preferences & Modules</h2>

          <div>
            <label className="block text-xs font-medium text-[#3A0805] mb-1">Display name</label>
            <input className="input-field" value={prefs.fullName} onChange={(e) => setPrefs({ ...prefs, fullName: e.target.value })} />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Daily step goal</label>
              <input type="number" min="1000" max="50000" step="500" className="input-field" value={prefs.dailyStepGoal} onChange={(e) => setPrefs({ ...prefs, dailyStepGoal: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Units</label>
              <select className="input-field" value={prefs.unitSystem} onChange={(e) => setPrefs({ ...prefs, unitSystem: e.target.value })}>
                <option value="metric">Metric (kg, cm, km)</option>
                <option value="imperial">Imperial preference</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFE6D8] border border-[#F5C2A9] p-4 flex items-start justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <Shield className="w-4 h-4 text-[#5C0702] mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-[#3A0805]">Enable Private Menstrual Cycle Tracker</div>
                <div className="text-[11px] text-[#74443F] mt-0.5">
                  Optional private module kept separate from general dashboard summaries. No medical predictions are made.
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              className="mt-1 w-4 h-4 accent-[#5C0702]"
              checked={prefs.enableMenstrualTracker}
              onChange={(e) => setPrefs({ ...prefs, enableMenstrualTracker: e.target.checked })}
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="w-4 h-4" /> Save Preferences
          </button>
        </form>

        <div className="space-y-5">
          <form onSubmit={changePassword} className="card-surface p-6 space-y-4">
            <h2 className="text-lg font-medium text-[#3A0805] flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#5C0702]" /> Change Password
            </h2>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Current password</label>
              <input type="password" required className="input-field" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">New password (min 8 chars)</label>
              <input type="password" minLength={8} required className="input-field" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} />
            </div>
            <button type="submit" className="btn-secondary">Update Password</button>
          </form>

          <div className="card-surface p-6 flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-[#3A0805]">Sign out of FitFlow</div>
              <div className="text-xs text-[#8F5D57]">Signed in as {user?.email}</div>
            </div>
            <button onClick={() => { logout(); navigate('/auth'); }} className="btn-secondary text-[#5C0702]">
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
