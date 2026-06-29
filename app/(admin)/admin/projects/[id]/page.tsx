import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";
import { chapterProgress } from "@/lib/phases";
import { ProgressPill } from "@/components/progress";
import {
  createChapter,
  deleteDocument,
  deleteProject,
  updateProject,
  uploadProjectDocument,
} from "@/app/actions/admin";

export default async function AdminProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      client: { select: { name: true, email: true } },
      documents: { orderBy: { createdAt: "asc" } },
      chapters: {
        orderBy: { order: "asc" },
        include: { phases: { select: { progress: true } } },
      },
    },
  });
  if (!project) notFound();

  const docs = await Promise.all(
    project.documents.map(async (d) => ({ ...d, url: await storage.url(d.key) }))
  );

  return (
    <div className="mx-auto max-w-5xl p-6 sm:p-10">
      <Link href="/admin/projects" className="text-sm font-medium text-brand hover:underline">
        ← All projects
      </Link>
      <div className="mt-2 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{project.code}</h1>
          <p className="text-slate-500">
            {project.name} · {project.client.name || project.client.email}
          </p>
        </div>
        <form action={deleteProject}>
          <input type="hidden" name="id" value={project.id} />
          <button className="text-sm font-medium text-red-600 hover:underline">
            Delete project
          </button>
        </form>
      </div>

      {/* Edit info */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Project Details</h2>
        <form action={updateProject} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={project.id} />
          <Field label="Code">
            <input name="code" defaultValue={project.code} className={inputCls} />
          </Field>
          <Field label="Name">
            <input name="name" defaultValue={project.name} className={inputCls} />
          </Field>
          <Field label="Location Name">
            <input name="locationName" defaultValue={project.locationName ?? ""} className={inputCls} />
          </Field>
          <Field label="Address">
            <input name="address" defaultValue={project.address ?? ""} className={inputCls} />
          </Field>
          <Field label="Latitude">
            <input name="lat" type="number" step="any" defaultValue={project.lat ?? ""} className={inputCls} />
          </Field>
          <Field label="Longitude">
            <input name="lng" type="number" step="any" defaultValue={project.lng ?? ""} className={inputCls} />
          </Field>
          <div className="sm:col-span-2">
            <button className={btnCls}>Save Changes</button>
          </div>
        </form>
      </section>

      {/* Documents */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Project Documents</h2>
        <div className="mb-4 space-y-2">
          {docs.map((d) => (
            <div key={d.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
              <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-brand hover:underline">
                📄 {d.title}
              </a>
              <form action={deleteDocument}>
                <input type="hidden" name="id" value={d.id} />
                <button className="text-xs font-medium text-red-600 hover:underline">Remove</button>
              </form>
            </div>
          ))}
          {docs.length === 0 && <p className="text-sm text-slate-500">No documents.</p>}
        </div>
        <form action={uploadProjectDocument} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="projectId" value={project.id} />
          <Field label="Title">
            <input name="title" required className={inputCls} placeholder="Scope of Supply" />
          </Field>
          <Field label="File">
            <input name="file" type="file" required className="text-sm" />
          </Field>
          <button className={btnCls}>Upload</button>
        </form>
      </section>

      {/* Chapters */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          Chapters ({project.chapters.length})
        </h2>
        <div className="mb-4 space-y-2">
          {project.chapters.map((c) => (
            <Link
              key={c.id}
              href={`/admin/chapters/${c.id}`}
              className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 transition hover:border-brand/40 hover:bg-slate-50"
            >
              <span className="font-medium text-slate-800">📁 {c.name}</span>
              <div className="flex items-center gap-3">
                <ProgressPill value={chapterProgress(c.phases)} />
                <span className="text-sm text-brand">Edit →</span>
              </div>
            </Link>
          ))}
          {project.chapters.length === 0 && (
            <p className="text-sm text-slate-500">No chapters yet.</p>
          )}
        </div>
        <form action={createChapter} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="projectId" value={project.id} />
          <Field label="New chapter name">
            <input name="name" required className={inputCls} placeholder="MANUAL MOULD FOR COLUMNS" />
          </Field>
          <button className={btnCls}>Add Chapter</button>
        </form>
      </section>
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";
const btnCls =
  "rounded-lg bg-brand px-4 py-2.5 font-semibold text-white transition hover:bg-brand-dark";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}
