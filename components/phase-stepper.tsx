import type { PhaseType } from "@prisma/client";
import { PHASE_LABELS, PHASE_ORDER } from "@/lib/phases";

type PhaseLite = { type: PhaseType; progress: number };

export default function PhaseStepper({ phases }: { phases: PhaseLite[] }) {
  const byType = new Map(phases.map((p) => [p.type, p.progress]));

  return (
    <div className="flex items-start justify-between gap-2 overflow-x-auto pb-2">
      {PHASE_ORDER.map((type, i) => {
        const pct = byType.get(type) ?? 0;
        const done = pct >= 100;
        const active = pct > 0 && pct < 100;
        return (
          <div
            key={type}
            className="flex min-w-[90px] flex-1 flex-col items-center text-center"
          >
            <div className="flex w-full items-center">
              <div
                className={`h-0.5 flex-1 ${i === 0 ? "opacity-0" : done || active ? "bg-brand" : "bg-slate-200"}`}
              />
              <div
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 ${
                  done
                    ? "border-brand bg-brand text-white"
                    : active
                    ? "border-brand bg-white text-brand"
                    : "border-slate-300 bg-white text-slate-300"
                }`}
              >
                {done ? (
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <span className="text-xs font-bold">{i + 1}</span>
                )}
              </div>
              <div
                className={`h-0.5 flex-1 ${i === PHASE_ORDER.length - 1 ? "opacity-0" : pct >= 100 ? "bg-brand" : "bg-slate-200"}`}
              />
            </div>
            <p className="mt-2 text-xs font-semibold text-slate-700">
              {PHASE_LABELS[type]}
            </p>
            <p
              className={`text-xs font-medium ${done ? "text-green-600" : active ? "text-amber-600" : "text-slate-400"}`}
            >
              {pct}%
            </p>
          </div>
        );
      })}
    </div>
  );
}
