import { prisma } from "@/lib/prisma";
import { PHASE_LABELS, PHASE_ORDER } from "@/lib/phases";
import {
  assignStage,
  createStaff,
  deleteStaff,
} from "@/app/actions/admin";

export default async function StaffPage() {
  const [staff, owners] = await Promise.all([
    prisma.user.findMany({
      where: { role: "STAFF" },
      orderBy: { createdAt: "asc" },
      include: { stageOwnerships: { select: { type: true } } },
    }),
    prisma.stageOwner.findMany({ include: { user: { select: { name: true, email: true } } } }),
  ]);

  const ownerByType = new Map(owners.map((o) => [o.type, o]));

  return (
    <div className="mx-auto max-w-5xl p-6 sm:p-10">
      <h1 className="text-3xl font-bold text-slate-900">Staff & Stages</h1>
      <p className="mt-1 text-slate-500">
        Create stage owners and assign who is in charge of each stage (applies
        across all projects).
      </p>

      {/* Stage assignment matrix */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          Stage Assignments
        </h2>
        <div className="space-y-2">
          {PHASE_ORDER.map((type) => {
            const current = ownerByType.get(type);
            return (
              <form
                key={type}
                action={assignStage}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 px-4 py-3"
              >
                <input type="hidden" name="type" value={type} />
                <span className="w-56 font-medium text-slate-800">
                  {PHASE_LABELS[type]}
                </span>
                <select
                  name="userId"
                  defaultValue={current?.userId ?? ""}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                >
                  <option value="">— Unassigned —</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name || s.email}
                    </option>
                  ))}
                </select>
                <button className="rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
                  Save
                </button>
              </form>
            );
          })}
        </div>
      </section>

      {/* Create staff */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          New Staff Member
        </h2>
        <form
          action={createStaff}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
        >
          <Field label="Name">
            <input name="name" className={inputCls} placeholder="Jane Doe" />
          </Field>
          <Field label="Email">
            <input name="email" type="email" required className={inputCls} placeholder="jane@buildtrack.dev" />
          </Field>
          <Field label="Password (min 6)">
            <input name="password" type="text" required minLength={6} className={inputCls} placeholder="temp-password" />
          </Field>
          <button className={btnCls}>Create Staff</button>
        </form>
      </section>

      {/* Staff list */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          All Staff ({staff.length})
        </h2>
        <div className="divide-y divide-slate-100">
          {staff.map((s) => (
            <div key={s.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium text-slate-800">{s.name || "—"}</p>
                <p className="text-sm text-slate-500">{s.email}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {s.stageOwnerships.length === 0
                    ? "No stages assigned"
                    : s.stageOwnerships
                        .map((o) => PHASE_LABELS[o.type])
                        .join(", ")}
                </p>
              </div>
              <form action={deleteStaff}>
                <input type="hidden" name="id" value={s.id} />
                <button className="text-sm font-medium text-red-600 hover:underline">
                  Delete
                </button>
              </form>
            </div>
          ))}
          {staff.length === 0 && (
            <p className="py-3 text-sm text-slate-500">No staff yet.</p>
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
