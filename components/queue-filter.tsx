"use client";

import { useRouter } from "next/navigation";

export default function QueueFilter({
  options,
  current,
  base,
  param = "project",
}: {
  options: { value: string; label: string }[];
  current: string;
  base: string;
  param?: string;
}) {
  const router = useRouter();
  return (
    <select
      value={current}
      onChange={(e) => {
        const v = e.target.value;
        router.push(v ? `${base}?${param}=${v}` : base);
      }}
      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
