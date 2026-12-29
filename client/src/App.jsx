import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LoadingState } from './components/ui/Primitives';
import AppLayout from './components/layout/AppLayout';

import AuthPage from './pages/AuthPage';
import OnboardingPage from './pages/OnboardingPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import NutritionPage from './pages/NutritionPage';
import FoodDiaryPage from './pages/FoodDiaryPage';
import WorkoutsPage from './pages/WorkoutsPage';
import ActivityPage from './pages/ActivityPage';
import SleepPage from './pages/SleepPage';
import RecoveryPage from './pages/RecoveryPage';
import MeasurementsPage from './pages/MeasurementsPage';
import HabitsPage from './pages/HabitsPage';
import CyclePage from './pages/CyclePage';
import AnalyticsPage from './pages/AnalyticsPage';
import CalendarPage from './pages/CalendarPage';
import SettingsPage from './pages/SettingsPage';

function ProtectedRoute({ children, allowIncompleteOnboarding = false }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-[#FFF4EC] flex items-center justify-center"><LoadingState message="Loading FitFlow..." /></div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (!allowIncompleteOnboarding && !user.onboardingCompleted) return <Navigate to="/onboarding" replace />;
  return children;
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-[#FFF4EC] flex items-center justify-center"><LoadingState message="Loading FitFlow..." /></div>;
  if (user) return <Navigate to={user.onboardingCompleted ? '/dashboard' : '/onboarding'} replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<PublicOnlyRoute><AuthPage /></PublicOnlyRoute>} />
            <Route
              path="/onboarding"
              element={
                <ProtectedRoute allowIncompleteOnboarding>
                  <OnboardingPage />
                </ProtectedRoute>
              }
            />

            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/nutrition" element={<NutritionPage />} />
              <Route path="/food-diary" element={<FoodDiaryPage />} />
              <Route path="/workouts" element={<WorkoutsPage />} />
              <Route path="/activity" element={<ActivityPage />} />
              <Route path="/sleep" element={<SleepPage />} />
              <Route path="/recovery" element={<RecoveryPage />} />
              <Route path="/measurements" element={<MeasurementsPage />} />
              <Route path="/habits" element={<HabitsPage />} />
              <Route path="/cycle" element={<CyclePage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
