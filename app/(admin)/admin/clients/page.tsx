import { prisma } from "@/lib/prisma";
import { createClient, deleteClient } from "@/app/actions/admin";

export default async function ClientsPage() {
  const clients = await prisma.user.findMany({
    where: { role: "CLIENT" },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { projects: true } } },
  });

  return (
    <div className="mx-auto max-w-5xl p-6 sm:p-10">
      <h1 className="text-3xl font-bold text-slate-900">Clients</h1>
      <p className="mt-1 text-slate-500">Create client logins and manage access.</p>

      {/* Create */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">New Client</h2>
        <form
          action={createClient}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
        >
          <Field label="Name">
            <input name="name" className={inputCls} placeholder="Acme Corp" />
          </Field>
          <Field label="Email">
            <input name="email" type="email" required className={inputCls} placeholder="client@acme.com" />
          </Field>
          <Field label="Password (min 6)">
            <input name="password" type="text" required minLength={6} className={inputCls} placeholder="temp-password" />
          </Field>
          <button className={btnCls}>Create Client</button>
        </form>
      </section>

      {/* List */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          All Clients ({clients.length})
        </h2>
        <div className="divide-y divide-slate-100">
          {clients.map((c) => (
            <div key={c.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium text-slate-800">{c.name || "—"}</p>
                <p className="text-sm text-slate-500">
                  {c.email} · {c._count.projects} project
                  {c._count.projects === 1 ? "" : "s"}
                </p>
              </div>
              <form action={deleteClient}>
                <input type="hidden" name="id" value={c.id} />
                <button className="text-sm font-medium text-red-600 hover:underline">
                  Delete
                </button>
              </form>
            </div>
          ))}
          {clients.length === 0 && (
            <p className="py-3 text-sm text-slate-500">No clients yet.</p>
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

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}
