"use client";

import { useRouter } from "next/navigation";

export default function ProjectSelector({
  projects,
  current,
  base = "/dashboard",
}: {
  projects: { id: string; code: string; name: string }[];
  current: string;
  base?: string;
}) {
  const router = useRouter();
  return (
    <select
      value={current}
      onChange={(e) => router.push(`${base}?project=${e.target.value}`)}
      className="w-full max-w-md rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
    >
      {projects.map((p) => (
        <option key={p.id} value={p.id}>
          {p.code} — {p.name}
        </option>
      ))}
    </select>
  );
}
