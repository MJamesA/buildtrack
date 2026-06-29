function tone(pct: number) {
  if (pct >= 100) return "bg-green-100 text-green-700";
  if (pct > 0) return "bg-amber-100 text-amber-700";
  return "bg-slate-100 text-slate-500";
}

export function ProgressPill({ value }: { value: number }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${tone(value)}`}
    >
      {value}%
    </span>
  );
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
      <div
        className="h-full rounded-full bg-brand transition-all"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}
