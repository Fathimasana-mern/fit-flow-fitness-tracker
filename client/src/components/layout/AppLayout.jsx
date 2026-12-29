import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UserCircle2,
  Salad,
  UtensilsCrossed,
  Dumbbell,
  Footprints,
  Moon,
  HeartPulse,
  Ruler,
  TrendingUp,
  CalendarDays,
  Settings,
  CheckSquare,
  Shield,
  LogOut,
  Menu,
  X,
  Leaf,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../ui/Primitives';

const PRIMARY_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/profile', label: 'My Profile', icon: UserCircle2 },
  { to: '/nutrition', label: 'Nutrition', icon: Salad },
  { to: '/food-diary', label: 'Food Diary', icon: UtensilsCrossed },
  { to: '/workouts', label: 'Workout Tracker', icon: Dumbbell },
  { to: '/activity', label: 'Activity Tracker', icon: Footprints },
  { to: '/sleep', label: 'Sleep Tracker', icon: Moon },
  { to: '/recovery', label: 'Recovery', icon: HeartPulse },
  { to: '/measurements', label: 'Body Measurements', icon: Ruler },
  { to: '/analytics', label: 'Progress & Analytics', icon: TrendingUp },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#FFE6D8] border-r border-[#F5C2A9]">
      <div className="px-5 py-5 flex items-center justify-between border-b border-[#F5C2A9]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#5C0702] text-white flex items-center justify-center shadow-sm">
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display text-lg font-medium text-[#3A0805] leading-tight">FitFlow</div>
            <div className="text-[10px] uppercase tracking-widest text-[#8F5D57]">Wellness Studio</div>
          </div>
        </div>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#74443F] hover:bg-[#FFC4A6]"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {user?.isDemo && (
        <div className="mx-3 mt-3 px-3 py-2 rounded-xl bg-[#FFE2D2] border border-[#F4B494] text-[11px] text-[#5C0702]">
          <strong>Demo Mode:</strong> Viewing sample records clearly separated from real accounts.
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all ${
                  isActive
                    ? 'bg-[#FFFFFF] text-[#5C0702] shadow-sm border border-[#F4B99B]'
                    : 'text-[#5C2A25] hover:bg-[#FFC9AD] hover:text-[#3A0805] border border-transparent'
                }`
              }
            >
              <Icon className="w-[17px] h-[17px] shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}

        <div className="pt-3 mt-3 border-t border-[#F5C2A9]">
          <div className="px-3.5 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-[#8F5D57]">
            Lifestyle
          </div>
          <NavLink
            to="/habits"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all ${
                isActive
                  ? 'bg-[#FFFFFF] text-[#5C0702] shadow-sm border border-[#F4B99B]'
                  : 'text-[#5C2A25] hover:bg-[#FFC9AD] hover:text-[#3A0805] border border-transparent'
              }`
            }
          >
            <CheckSquare className="w-[17px] h-[17px] shrink-0" />
            <span className="truncate">Habits & Streaks</span>
          </NavLink>

          {user?.preferences?.enableMenstrualTracker && (
            <NavLink
              to="/cycle"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all ${
                  isActive
                    ? 'bg-[#FFFFFF] text-[#5C0702] shadow-sm border border-[#F4B99B]'
                    : 'text-[#5C2A25] hover:bg-[#FFC9AD] hover:text-[#3A0805] border border-transparent'
                }`
              }
            >
              <Shield className="w-[17px] h-[17px] shrink-0" />
              <span className="truncate">Cycle (Private)</span>
            </NavLink>
          )}
        </div>
      </nav>

      <div className="p-3 border-t border-[#F5C2A9]">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#FFFFFF]/70 border border-[#F5C2A9]">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#3A0805] truncate">{user?.fullName}</div>
            <div className="text-[11px] text-[#8F5D57] truncate">{user?.email}</div>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg text-[#74443F] hover:bg-[#FFE4D6] hover:text-[#5C0702] transition shrink-0"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FFF4EC]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-[#3A0805]/35 backdrop-blur-[1px]" onClick={() => setMobileOpen(false)} />
          <div className="relative z-50 w-72 max-w-[82vw] h-full shadow-2xl">{renderSidebarContent()}</div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#FFF4EC]/95 backdrop-blur border-b border-[#FFC4A6]">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-2 -ml-1 rounded-xl text-[#3A0805] hover:bg-[#FFDCC9]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#5C0702] text-white flex items-center justify-center">
                <Leaf className="w-4 h-4" />
              </div>
              <span className="font-display text-lg text-[#3A0805]">FitFlow</span>
            </div>
          </div>
          {user?.isDemo && <Badge tone="sand">Demo Mode</Badge>}
        </header>

        <main className="flex-1 px-4 sm:px-7 lg:px-10 py-6 sm:py-8 max-w-[1360px] w-full mx-auto animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
