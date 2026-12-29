import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Leaf, ArrowRight, ShieldCheck, Activity, Moon, Salad, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AuthPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register(fullName, email, password);
        toast.success('Welcome to FitFlow! Let’s personalize your plan.');
        navigate('/onboarding');
      } else {
        const u = await login(email, password);
        toast.success(`Welcome back, ${u.fullName}.`);
        navigate(u.onboardingCompleted ? '/dashboard' : '/onboarding');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const demoEmail = import.meta.env.VITE_DEMO_EMAIL || '';
  const demoPassword = import.meta.env.VITE_DEMO_PASSWORD || '';

  const handleDemoLogin = async () => {
    setError('');
    if (!demoEmail || !demoPassword) {
      setError(
        'Demo mode credentials are not configured in this environment. Please create your own account or sign in with your email and password.'
      );
      return;
    }
    setSubmitting(true);
    try {
      await login(demoEmail, demoPassword);
      toast.success('Signed into explicit Demo Mode with sample data.');
      navigate('/dashboard');
    } catch (err) {
      setError(
        err.message?.includes('Invalid')
          ? 'Demo account has not been seeded yet. Run "DEMO_PASSWORD=... npm --prefix server run seed -- --demo" to enable demo mode, or create your own account.'
          : err.message
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF4EC] grid lg:grid-cols-12">
      {/* Left Brand / Editorial Panel */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between p-12 bg-[#FFD0B8] border-r border-[#F5C2A9] relative overflow-hidden">
        <div
          className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full opacity-40 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #FFA175 0%, transparent 70%)' }}
        />
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-xl bg-[#5C0702] text-white flex items-center justify-center shadow-sm">
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display text-2xl text-[#3A0805] leading-none">FitFlow</div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-[#8F5D57] mt-1">
              Personal Wellness Platform
            </div>
          </div>
        </div>

        <div className="max-w-xl relative z-10 my-10">
          <h1 className="font-display text-4xl xl:text-5xl text-[#3A0805] leading-[1.12]">
            Calm, evidence-informed tracking for your whole routine.
          </h1>
          <p className="mt-5 text-base text-[#6E3E3A] leading-relaxed">
            Estimate maintenance calories transparently, build sustainable nutrition targets, log strength training
            and daily movement, and connect sleep with how you feel—without aggressive diets or cluttered screens.
          </p>

          <div className="grid grid-cols-2 gap-4 mt-10">
            {[
              { icon: Salad, title: 'Honest Nutrition', desc: 'USDA reference entries & macro-consistent targets.' },
              { icon: Activity, title: 'Strength & Cardio', desc: 'Sets, reps, progressive overload & daily steps.' },
              { icon: Moon, title: 'Sleep & Recovery', desc: 'Restorative routines with non-medical insights.' },
              { icon: ShieldCheck, title: 'Safety & Privacy', desc: 'Age/health safeguards and private user records.' },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl bg-[#FFFFFF]/75 border border-[#F5C2A9] p-4">
                <item.icon className="w-5 h-5 text-[#5C0702] mb-2" />
                <div className="text-sm font-semibold text-[#3A0805]">{item.title}</div>
                <div className="text-xs text-[#74443F] mt-0.5 leading-relaxed">{item.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-[#8F5D57] relative z-10">
          FitFlow provides informational wellness estimates only—not medical advice or clinical diagnoses.
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-xl bg-[#5C0702] text-white flex items-center justify-center">
              <Leaf className="w-5 h-5" />
            </div>
            <span className="font-display text-2xl text-[#3A0805]">FitFlow</span>
          </div>

          <div className="card-surface p-7 sm:p-8">
            <div className="flex rounded-xl bg-[#FFE4D6] p-1 mb-6">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                  mode === 'login' ? 'bg-white text-[#3A0805] shadow-sm' : 'text-[#74443F]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); }}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                  mode === 'register' ? 'bg-white text-[#3A0805] shadow-sm' : 'text-[#74443F]'
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 className="font-display text-2xl text-[#3A0805]">
              {mode === 'login' ? 'Welcome back' : 'Start your FitFlow journey'}
            </h2>
            <p className="text-sm text-[#74443F] mt-1 mb-6">
              {mode === 'login'
                ? 'Sign in to access your dashboard and personal records.'
                : 'Register in seconds, then personalize your targets in a guided setup.'}
            </p>

            {error && (
              <div className="mb-4 rounded-xl bg-[#FFE2D6] border border-[#EBCAC2] px-4 py-3 text-xs text-[#5C0702]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Full name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Alex Morgan"
                    className="input-field"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Email address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3A0805] mb-1.5">Password</label>
                <input
                  type="password"
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                  className="input-field"
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5 mt-2">
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    {mode === 'login' ? 'Sign In' : 'Create Account'}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {demoEmail && demoPassword ? (
              <div className="mt-6 pt-5 border-t border-[#F8D3BF]">
                <button
                  type="button"
                  onClick={handleDemoLogin}
                  disabled={submitting}
                  className="btn-secondary w-full text-xs py-2.5"
                >
                  Explore Explicit Demo Mode (Sample Account)
                </button>
                <p className="text-[11px] text-[#8F5D57] text-center mt-2">
                  Regular accounts always start completely empty—no fake records are ever added.
                </p>
              </div>
            ) : (
              <p className="mt-6 pt-5 border-t border-[#F8D3BF] text-[11px] text-[#8F5D57] text-center">
                New accounts always start completely empty—no fake records are ever added.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
