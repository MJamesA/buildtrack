import LoginForm from "./login-form";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "BuildTrack";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen">
      {/* Brand panel */}
      <div className="hidden w-1/2 flex-col justify-between bg-brand p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-white/15 text-lg font-black">
            B
          </div>
          <span className="text-xl font-bold tracking-tight">{APP_NAME}</span>
        </div>
        <div>
          <h1 className="text-4xl font-bold leading-tight">
            Track your projects, monitor every phase.
          </h1>
          <p className="mt-4 max-w-md text-white/70">
            From creation to technical documentation — follow your manufacturing
            progress in real time.
          </p>
        </div>
        <p className="text-sm text-white/50">
          © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
        </p>
      </div>

      {/* Form panel */}
      <div className="flex w-full items-center justify-center p-6 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900">
              Welcome to {APP_NAME}
            </h2>
            <p className="mt-1 text-sm font-medium text-brand">Client Access</p>
          </div>

          <LoginForm />

          <p className="mt-6 text-center text-xs text-slate-500">
            If you don&apos;t have an account or forgot your password, contact the
            administrator at{" "}
            <span className="font-medium text-slate-700">
              admin@buildtrack.dev
            </span>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
