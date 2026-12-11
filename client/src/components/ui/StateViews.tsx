import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';

export function LoadingState({ message = 'Loading data...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16 text-slate-500">
      <Loader2 className="h-7 w-7 animate-spin text-[#2563EB]" />
      <p className="mt-3 text-sm font-medium">{message}</p>
    </div>
  );
}

export function EmptyState({
  title = 'Nothing here yet',
  description = 'No records match your current criteria.',
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
      <Inbox className="h-9 w-9 text-slate-400" />
      <h4 className="mt-3 text-sm font-semibold text-slate-800">{title}</h4>
      <p className="mt-1 max-w-sm text-xs text-slate-500">{description}</p>
    </div>
  );
}

export function ErrorState({
  message = 'Failed to load data. Please try again.',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/50 py-12 text-center">
      <AlertTriangle className="h-8 w-8 text-rose-500" />
      <p className="mt-2 text-sm font-medium text-rose-800">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
        >
          Retry
        </button>
      )}
    </div>
  );
}
