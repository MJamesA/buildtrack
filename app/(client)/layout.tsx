import Sidebar from "@/components/sidebar";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "BuildTrack";

export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const projects = await prisma.project.findMany({
    where: { clientId: user.id },
    orderBy: { createdAt: "asc" },
    select: { id: true, code: true },
  });

  return (
    <div className="flex min-h-screen">
      <Sidebar
        appName={APP_NAME}
        user={user}
        links={[{ href: "/dashboard", label: "Home", icon: "home" }]}
        projects={projects}
        projectsBaseHref="/dashboard"
      />
      <main className="flex-1 overflow-x-hidden bg-slate-100">{children}</main>
    </div>
  );
}
