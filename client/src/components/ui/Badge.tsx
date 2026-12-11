import type { ReactNode } from 'react';

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'neutral';

const variants: Record<BadgeVariant, string> = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  warning: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  danger: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  info: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  purple: 'bg-purple-50 text-purple-700 ring-purple-600/20',
  neutral: 'bg-slate-100 text-slate-700 ring-slate-500/20',
};

export function Badge({
  children,
  variant = 'neutral',
}: {
  children: ReactNode;
  variant?: BadgeVariant;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${variants[variant]}`}
    >
      {children}
    </span>
  );
}

export function statusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case 'ACTIVE':
    case 'PAID':
    case 'SUCCESS':
    case 'PRESENT':
    case 'PUBLISHED':
      return 'success';
    case 'PARTIAL':
    case 'ON_LEAVE':
    case 'LATE':
    case 'SCHEDULED':
    case 'PENDING':
      return 'warning';
    case 'OVERDUE':
    case 'SUSPENDED':
    case 'DROPPED':
    case 'ABSENT':
    case 'FAILED':
      return 'danger';
    case 'GRADUATED':
    case 'EXCUSED':
    case 'COMPLETED':
      return 'purple';
    default:
      return 'neutral';
  }
}
