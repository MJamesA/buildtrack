import { redirect } from "next/navigation";

export default function Home() {
  // Middleware routes authed users to /dashboard or /admin, and
  // unauthenticated users to /login.
  redirect("/dashboard");
}
