import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { storage } from "@/lib/storage";
import { chapterProgress } from "@/lib/phases";
import { ProgressPill } from "@/components/progress";
import ProjectSelector from "@/components/project-selector";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "BuildTrack";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const user = await requireUser();
  const { project: projectParam } = await searchParams;

  const projects = await prisma.project.findMany({
    where: { clientId: user.id },
    orderBy: { createdAt: "asc" },
    select: { id: true, code: true, name: true },
  });

  if (projects.length === 0) {
    return (
      <div className="p-10">
        <h1 className="text-2xl font-bold">Welcome to {APP_NAME}</h1>
        <p className="mt-4 text-slate-600">
          No projects have been assigned to your account yet. Please contact your
          administrator.
        </p>
      </div>
    );
  }

  const selectedId =
    projects.find((p) => p.id === projectParam)?.id ?? projects[0].id;

  const project = await prisma.project.findUnique({
    where: { id: selectedId },
    include: {
      documents: { orderBy: { createdAt: "asc" } },
      chapters: {
        orderBy: { order: "asc" },
        include: { phases: { select: { progress: true } } },
      },
    },
  });

  if (!project) return null;

  const docs = await Promise.all(
    project.documents.map(async (d) => ({
      ...d,
      url: await storage.url(d.key),
    }))
  );

  return (
    <div className="mx-auto max-w-5xl p-6 sm:p-10">
      <h1 className="text-3xl font-bold text-slate-900">
        Welcome to {APP_NAME}
      </h1>
      <p className="mt-1 text-slate-500">
        Track your projects and monitor progress ({projects.length} project
        {projects.length === 1 ? "" : "s"} loaded)
      </p>

      <div className="mt-8">
        <label className="mb-1 block text-sm font-medium text-slate-700">
          Select Project ({projects.length} available)
        </label>
        <ProjectSelector projects={projects} current={selectedId} />
      </div>

      {/* Documents */}
      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">
          Project Documents
        </h2>
        {docs.length === 0 ? (
          <p className="text-sm text-slate-500">No documents.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {docs.map((d) => (
              <div
                key={d.id}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-slate-400">📄</span>
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium text-slate-800">
                      {d.title}
                    </p>
                    <a
                      href={d.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block text-sm font-medium text-brand hover:underline"
                    >
                      ↗ View
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Chapters */}
      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Chapters ({project.chapters.length}){" "}
            <span className="text-sm font-normal text-slate-400">
              — {project.code}
            </span>
          </h2>
        </div>

        <div className="space-y-3">
          {project.chapters.map((c) => {
            const pct = chapterProgress(c.phases);
            return (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-4 transition hover:border-brand/40 hover:bg-slate-50"
              >
                <div className="flex items-center gap-3">
                  <span className="text-slate-400">📁</span>
                  <span className="font-medium text-slate-800">{c.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <ProgressPill value={pct} />
                  <Link
                    href={`/chapter/${c.id}`}
                    className="text-sm font-medium text-brand hover:underline"
                  >
                    View details →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
