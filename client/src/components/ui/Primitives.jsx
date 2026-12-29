import { X, Loader2 } from 'lucide-react';
import { clampPercent } from '../../lib/format';

export function PageHeader({ title, subtitle, action, badge }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-medium text-[#3A0805]">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="text-sm text-[#6E3E3A] mt-1">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2.5 shrink-0">{action}</div>}
    </div>
  );
}

export function StatCard({ label, value, unit, sublabel, icon: Icon, accent = 'sage', progress }) {
  const iconBg = {
    sage: 'bg-[#FFD0B8] text-[#5C0702]',
    sand: 'bg-[#FFD0B8] text-[#7A1F14]',
    slate: 'bg-[#FFE6D8] text-[#5C0702]',
    terra: 'bg-[#FFD0B8] text-[#5C0702]',
  }[accent] || 'bg-[#FFD0B8] text-[#5C0702]';

  return (
    <div className="card-surface p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium uppercase tracking-wider text-[#8F5D57]">{label}</span>
        {Icon && (
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-2xl font-semibold text-[#3A0805] tabular-nums">{value}</span>
        {unit && <span className="text-sm text-[#8F5D57]">{unit}</span>}
      </div>
      {progress !== undefined && (
        <ProgressBar value={progress.value} max={progress.max} color={progress.color} height="h-1.5" />
      )}
      {sublabel && <span className="text-xs text-[#74443F]">{sublabel}</span>}
    </div>
  );
}

export function ProgressBar({ label, value = 0, max = 100, unit = '', color = '#FFA175', height = 'h-2', showNumbers = false }) {
  const pct = clampPercent(value, max);
  const over = max > 0 && value > max;
  return (
    <div className="w-full">
      {(label || showNumbers) && (
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-medium text-[#3A0805]">{label}</span>
          {showNumbers && (
            <span className={`tabular-nums ${over ? 'text-[#5C0702] font-medium' : 'text-[#74443F]'}`}>
              {Math.round(value * 10) / 10} / {Math.round(max)} {unit}
            </span>
          )}
        </div>
      )}
      <div className={`w-full rounded-full bg-[#FADCC9] overflow-hidden ${height}`}>
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${pct}%`, backgroundColor: over ? '#7A120A' : color }}
        />
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card-surface p-10 text-center flex flex-col items-center justify-center">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-[#FFD0B8] text-[#FFA175] flex items-center justify-center mb-4">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[#3A0805]">{title}</h3>
      {description && <p className="text-sm text-[#74443F] max-w-md mt-1.5">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingState({ message = 'Loading your data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-[#74443F] gap-3">
      <Loader2 className="w-6 h-6 animate-spin text-[#FFA175]" />
      <span className="text-sm">{message}</span>
    </div>
  );
}

export function Badge({ children, tone = 'sage' }) {
  const styles = {
    sage: 'bg-[#FFD0B8] text-[#5C0702] border-[#F4B696]',
    sand: 'bg-[#FFD0B8] text-[#5C0702] border-[#F4B99B]',
    slate: 'bg-[#FFE6D8] text-[#5C0702] border-[#F4B99B]',
    terra: 'bg-[#FFD0B8] text-[#5C0702] border-[#F0AE8E]',
    neutral: 'bg-[#FFEBE0] text-[#5C2A25] border-[#F5C7B0]',
  }[tone];

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles}`}>
      {children}
    </span>
  );
}

export function Modal({ open, onClose, title, subtitle, children, size = 'md' }) {
  if (!open) return null;
  const maxW = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' }[size] || 'max-w-xl';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3A0805]/35 backdrop-blur-[2px] animate-fade-in">
      <div
        className={`w-full ${maxW} max-h-[90vh] flex flex-col rounded-3xl bg-[#FFFFFF] border border-[#F5C2A9] shadow-2xl overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#F8D3BF]">
          <div>
            <h2 className="text-xl font-medium text-[#3A0805]">{title}</h2>
            {subtitle && <p className="text-xs text-[#74443F] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#8F5D57] hover:bg-[#FFE4D6] hover:text-[#3A0805] transition"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function RatingPills({ value, onChange, labels = ['1', '2', '3', '4', '5'] }) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {[1, 2, 3, 4, 5].map((num, idx) => {
        const active = Number(value) === num;
        return (
          <button
            type="button"
            key={num}
            onClick={() => onChange(num)}
            className={`rounded-xl border px-2 py-2.5 text-xs font-medium transition ${
              active
                ? 'bg-[#5C0702] border-[#5C0702] text-white shadow-sm'
                : 'bg-[#FFF8F3] border-[#F4BC9F] text-[#5C2A25] hover:bg-[#FFE4D6]'
            }`}
          >
            <div className="text-sm font-semibold">{num}</div>
            <div className={`text-[10px] mt-0.5 truncate ${active ? 'text-white/85' : 'text-[#8F5D57]'}`}>
              {labels[idx]}
            </div>
          </button>
        );
      })}
    </div>
  );
}
