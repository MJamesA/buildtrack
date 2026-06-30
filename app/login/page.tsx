import LoginForm from "./login-form";
import Logo from "@/components/logo";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "AGC Group";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen">
      {/* Brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-ink p-12 text-white lg:flex">
        {/* subtle green accent */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/20 blur-3xl" />
        <Logo subtitle="GROUP" variant="light" />
        <div className="relative">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-brand">
            Precast · Project Progress
          </p>
          <h1 className="text-4xl font-bold leading-tight">
            Track your projects, monitor every phase.
          </h1>
          <p className="mt-4 max-w-md text-white/60">
            From creation to technical documentation — follow your manufacturing
            progress in real time.
          </p>
        </div>
        <p className="relative text-sm text-white/40">
          © {new Date().getFullYear()} AGC Group Holdings Ltd. All rights
          reserved.
        </p>
      </div>

      {/* Form panel */}
      <div className="flex w-full items-center justify-center p-6 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo subtitle="GROUP" variant="dark" />
          </div>
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-ink">Welcome to {APP_NAME}</h2>
            <p className="mt-1 text-sm font-semibold text-brand">Client Access</p>
          </div>

          <LoginForm />

          <p className="mt-6 text-center text-xs text-slate-500">
            If you don&apos;t have an account or forgot your password, contact the
            administrator at{" "}
            <span className="font-medium text-slate-700">info@agc-group.com</span>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
