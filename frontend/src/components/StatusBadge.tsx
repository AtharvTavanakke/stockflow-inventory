export function StatusBadge({
  status,
}: {
  status: string;
}) {
  const map: Record<string, string> = {
    OK: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    LOW_STOCK: 'bg-amber-50 text-amber-700 border-amber-200',
    LOW: 'bg-amber-50 text-amber-700 border-amber-200',
    OUT_OF_STOCK: 'bg-rose-50 text-rose-700 border-rose-200',
    OUT: 'bg-rose-50 text-rose-700 border-rose-200',
    RECEIVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200',
    PURCHASE: 'bg-blue-50 text-blue-700 border-blue-200',
    SALE: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    OPENING: 'bg-slate-100 text-slate-700 border-slate-200',
    RETURN: 'bg-purple-50 text-purple-700 border-purple-200',
    ADJUSTMENT: 'bg-amber-50 text-amber-700 border-amber-200',
  };

  const cls = map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}
