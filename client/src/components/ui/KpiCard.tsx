import type { ReactNode } from 'react';

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  accent?: 'blue' | 'emerald' | 'amber' | 'purple';
  trend?: string;
}

const accentStyles = {
  blue: 'bg-blue-50 text-[#2563EB]',
  emerald: 'bg-emerald-50 text-[#10B981]',
  amber: 'bg-amber-50 text-[#F59E0B]',
  purple: 'bg-purple-50 text-[#7C3AED]',
};

export function KpiCard({
  title,
  value,
  subtitle,
  icon,
  accent = 'blue',
  trend,
}: KpiCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className={`rounded-lg p-2.5 ${accentStyles[accent]}`}>{icon}</div>
      </div>
      {trend && (
        <div className="mt-3 border-t border-slate-100 pt-2.5 text-xs font-medium text-emerald-600">
          {trend}
        </div>
      )}
    </div>
  );
}
