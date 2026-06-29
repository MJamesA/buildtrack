import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createProject } from "@/app/actions/admin";
import { chapterProgress } from "@/lib/phases";

export default async function ProjectsPage() {
  const [clients, projects] = await Promise.all([
    prisma.user.findMany({
      where: { role: "CLIENT" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true },
    }),
    prisma.project.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        client: { select: { name: true, email: true } },
        chapters: { include: { phases: { select: { progress: true } } } },
      },
    }),
  ]);

  return (
    <div className="mx-auto max-w-5xl p-6 sm:p-10">
      <h1 className="text-3xl font-bold text-slate-900">Projects</h1>
      <p className="mt-1 text-slate-500">Create and manage client projects.</p>

      {/* Create */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">New Project</h2>
        {clients.length === 0 ? (
          <p className="text-sm text-slate-500">
            Create a client first on the{" "}
            <Link href="/admin/clients" className="text-brand hover:underline">
              Clients
            </Link>{" "}
            page.
          </p>
        ) : (
          <form action={createProject} className="grid gap-4 sm:grid-cols-2">
            <Field label="Project Code">
              <input name="code" required className={inputCls} placeholder="PRJ25-010 ACME" />
            </Field>
            <Field label="Project Name">
              <input name="name" required className={inputCls} placeholder="Plant Equipment Package" />
            </Field>
            <Field label="Client">
              <select name="clientId" required className={inputCls}>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name || c.email}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Factory / Location Name">
              <input name="locationName" className={inputCls} placeholder="Main Factory" />
            </Field>
            <Field label="Address">
              <input name="address" className={inputCls} placeholder="Industrial Park, Unit 12" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Latitude">
                <input name="lat" type="number" step="any" className={inputCls} placeholder="37.3382" />
              </Field>
              <Field label="Longitude">
                <input name="lng" type="number" step="any" className={inputCls} placeholder="-5.8412" />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <button className={btnCls}>Create Project</button>
            </div>
          </form>
        )}
      </section>

      {/* List */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          All Projects ({projects.length})
        </h2>
        <div className="divide-y divide-slate-100">
          {projects.map((p) => {
            const overall =
              p.chapters.length === 0
                ? 0
                : Math.round(
                    p.chapters.reduce(
                      (acc, c) => acc + chapterProgress(c.phases),
                      0
                    ) / p.chapters.length
                  );
            return (
              <Link
                key={p.id}
                href={`/admin/projects/${p.id}`}
                className="flex items-center justify-between py-3 hover:opacity-80"
              >
                <div>
                  <p className="font-medium text-slate-800">{p.code}</p>
                  <p className="text-sm text-slate-500">
                    {p.name} · {p.client.name || p.client.email} ·{" "}
                    {p.chapters.length} chapters
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {overall}%
                </span>
              </Link>
            );
          })}
          {projects.length === 0 && (
            <p className="py-3 text-sm text-slate-500">No projects yet.</p>
          )}
        </div>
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
