import Sidebar from "@/components/sidebar";
import { requireAdmin } from "@/lib/session";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "BuildTrack";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();

  return (
    <div className="flex min-h-screen">
      <Sidebar
        appName={`${APP_NAME} Admin`}
        user={user}
        links={[
          { href: "/admin", label: "Overview", icon: "home" },
          { href: "/admin/clients", label: "Clients", icon: "users" },
          { href: "/admin/staff", label: "Staff", icon: "users" },
          { href: "/admin/projects", label: "Projects", icon: "folder" },
        ]}
      />
      <main className="flex-1 overflow-x-hidden bg-slate-100">{children}</main>
    </div>
  );
}
