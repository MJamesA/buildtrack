import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function AdminOverview() {
  const [clients, projects, chapters] = await Promise.all([
    prisma.user.count({ where: { role: "CLIENT" } }),
    prisma.project.count(),
    prisma.chapter.count(),
  ]);

  const recentProjects = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
    take: 5,
    include: { client: { select: { name: true, email: true } }, _count: { select: { chapters: true } } },
  });

  const stats = [
    { label: "Clients", value: clients, href: "/admin/clients" },
    { label: "Projects", value: projects, href: "/admin/projects" },
    { label: "Chapters", value: chapters, href: "/admin/projects" },
  ];

  return (
    <div className="mx-auto max-w-5xl p-6 sm:p-10">
      <h1 className="text-3xl font-bold text-slate-900">Overview</h1>
      <p className="mt-1 text-slate-500">Manage clients, projects and progress.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-brand/40"
          >
            <p className="text-sm font-medium text-slate-500">{s.label}</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{s.value}</p>
          </Link>
        ))}
      </div>

      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Recent Projects</h2>
          <Link href="/admin/projects" className="text-sm font-medium text-brand hover:underline">
            View all →
          </Link>
        </div>
        {recentProjects.length === 0 ? (
          <p className="text-sm text-slate-500">No projects yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentProjects.map((p) => (
              <Link
                key={p.id}
                href={`/admin/projects/${p.id}`}
                className="flex items-center justify-between py-3 hover:opacity-80"
              >
                <div>
                  <p className="font-medium text-slate-800">{p.code}</p>
                  <p className="text-sm text-slate-500">
                    {p.client.name || p.client.email} · {p._count.chapters} chapters
                  </p>
                </div>
                <span className="text-brand">→</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
