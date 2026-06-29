import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";
import { ownedStageTypes } from "@/lib/stage-owners";
import { PHASE_LABELS, sortPhases } from "@/lib/phases";
import { ProgressPill } from "@/components/progress";
import QueueFilter from "@/components/queue-filter";

export default async function StaffQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const user = await requireStaff();
  const { project: projectFilter } = await searchParams;
  const owned = await ownedStageTypes(user.id);

  if (owned.length === 0) {
    return (
      <div className="p-10">
        <h1 className="text-2xl font-bold text-slate-900">My Queue</h1>
        <p className="mt-4 text-slate-600">
          You don&apos;t have any stages assigned yet. Please contact an
          administrator.
        </p>
      </div>
    );
  }

  const projects = await prisma.project.findMany({
    orderBy: { code: "asc" },
    select: { id: true, code: true },
  });

  const chapters = await prisma.chapter.findMany({
    where: projectFilter ? { projectId: projectFilter } : {},
    orderBy: [{ project: { code: "asc" } }, { order: "asc" }],
    include: {
      project: { select: { code: true } },
      phases: { select: { id: true, type: true, progress: true } },
    },
  });

  const orderedOwned = sortPhases(owned.map((type) => ({ type }))).map(
    (p) => p.type
  );

  return (
    <div className="mx-auto max-w-5xl p-6 sm:p-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">My Queue</h1>
          <p className="mt-1 text-slate-500">
            Stages you manage:{" "}
            <span className="font-medium text-slate-700">
              {orderedOwned.map((t) => PHASE_LABELS[t]).join(", ")}
            </span>
          </p>
        </div>
        <QueueFilter
          base="/staff"
          current={projectFilter ?? ""}
          options={[
            { value: "", label: "All projects" },
            ...projects.map((p) => ({ value: p.id, label: p.code })),
          ]}
        />
      </div>

      {orderedOwned.map((type) => {
        const rows = chapters
          .map((c) => {
            const ph = c.phases.find((p) => p.type === type);
            return ph ? { chapter: c, progress: ph.progress } : null;
          })
          .filter((x): x is { chapter: (typeof chapters)[number]; progress: number } => !!x)
          // incomplete first, then by project/name
          .sort((a, b) => a.progress - b.progress);

        const pending = rows.filter((r) => r.progress < 100).length;

        return (
          <section
            key={type}
            className="mt-8 rounded-2xl border border-slate-200 bg-white p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                {PHASE_LABELS[type]} Stage
              </h2>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
                {pending} pending
              </span>
            </div>

            <div className="space-y-2">
              {rows.map(({ chapter, progress }) => (
                <Link
                  key={chapter.id}
                  href={`/staff/chapter/${chapter.id}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 transition hover:border-brand/40 hover:bg-slate-50"
                >
                  <div>
                    <p className="font-medium text-slate-800">{chapter.name}</p>
                    <p className="text-xs text-slate-500">
                      {chapter.project.code}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <ProgressPill value={progress} />
                    <span className="text-sm text-brand">Open →</span>
                  </div>
                </Link>
              ))}
              {rows.length === 0 && (
                <p className="text-sm text-slate-500">No chapters.</p>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
