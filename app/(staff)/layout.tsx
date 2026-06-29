import Sidebar from "@/components/sidebar";
import { requireStaff } from "@/lib/session";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "BuildTrack";

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireStaff();

  return (
    <div className="flex min-h-screen">
      <Sidebar
        appName={`${APP_NAME} Staff`}
        user={user}
        links={[{ href: "/staff", label: "My Queue", icon: "home" }]}
      />
      <main className="flex-1 overflow-x-hidden bg-slate-100">{children}</main>
    </div>
  );
}
