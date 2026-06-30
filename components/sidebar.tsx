"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/app/actions/auth";
import Logo from "@/components/logo";

type NavLink = { href: string; label: string; icon: string };

export type SidebarProps = {
  appName: string;
  user: { name?: string | null; email?: string | null; role: string };
  links: NavLink[];
  projects?: { id: string; code: string }[];
  projectsBaseHref?: string; // e.g. "/dashboard" or "/admin/projects"
};

function Icon({ name }: { name: string }) {
  const common = "h-6 w-6 shrink-0";
  switch (name) {
    case "home":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 11l9-8 9 8M5 10v10h14V10" /></svg>
      );
    case "folder":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" /></svg>
      );
    case "users":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0112 0M16 7a3 3 0 010 6M21 20a6 6 0 00-4-5.6" /></svg>
      );
    case "logout":
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 17l5-5-5-5M21 12H9M9 4H5a2 2 0 00-2 2v12a2 2 0 002 2h4" /></svg>
      );
    default:
      return null;
  }
}

export default function Sidebar({
  appName,
  user,
  links,
  projects,
  projectsBaseHref = "/dashboard",
}: SidebarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(true);
  const subtitle = appName.replace(/^AGC\s*/i, "").trim() || "GROUP";

  return (
    <aside className="flex w-80 shrink-0 flex-col bg-ink text-white">
      {/* Brand */}
      <div className="px-7 py-8">
        <Logo subtitle={subtitle} variant="light" size="lg" />
      </div>

      {/* User */}
      <div className="mx-4 mb-4 flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3.5">
        <div className="grid h-11 w-11 place-items-center rounded-full bg-white/20 text-base font-semibold uppercase">
          {(user.name || user.email || "?").charAt(0)}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-medium">
            {user.name || user.email}
          </p>
          <p className="text-xs text-white/60">
            {user.role === "ADMIN"
              ? "Administrator"
              : user.role === "STAFF"
              ? "Staff"
              : "Client"}
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1.5 px-4 scrollbar-thin overflow-y-auto">
        {links.map((l) => {
          const active =
            l.href === pathname ||
            (l.href !== "/dashboard" &&
              l.href !== "/admin" &&
              pathname.startsWith(l.href));
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex items-center gap-3.5 rounded-xl px-4 py-3 text-[15px] font-medium transition ${
                active
                  ? "bg-brand text-white"
                  : "text-white/70 hover:bg-white/10"
              }`}
            >
              <Icon name={l.icon} />
              {l.label}
            </Link>
          );
        })}

        {/* Projects expandable */}
        {projects && (
          <div>
            <button
              onClick={() => setOpen((o) => !o)}
              className="flex w-full items-center gap-3.5 rounded-xl px-4 py-3 text-[15px] font-medium text-white/80 transition hover:bg-white/10"
            >
              <Icon name="folder" />
              <span className="flex-1 text-left">Projects</span>
              <svg
                className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            {open && (
              <div className="mt-1 space-y-0.5 pl-5">
                {projects.length === 0 && (
                  <p className="px-4 py-2 text-sm text-white/50">No projects</p>
                )}
                {projects.map((p) => (
                  <Link
                    key={p.id}
                    href={`${projectsBaseHref}?project=${p.id}`}
                    className="block truncate rounded-lg px-4 py-2.5 text-sm text-white/70 transition hover:bg-white/10 hover:text-white"
                  >
                    {p.code}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Logout */}
      <form action={logout} className="p-4">
        <button
          type="submit"
          className="flex w-full items-center gap-3.5 rounded-xl px-4 py-3 text-[15px] font-medium text-white/80 transition hover:bg-white/10"
        >
          <Icon name="logout" />
          Log Out
        </button>
      </form>
    </aside>
  );
}
