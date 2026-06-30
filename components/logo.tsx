export default function Logo({
  subtitle = "GROUP",
  variant = "light",
}: {
  subtitle?: string;
  variant?: "light" | "dark";
}) {
  const wordmark = variant === "light" ? "text-white" : "text-ink";
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-9 w-9 place-items-center rounded-md bg-brand font-extrabold tracking-tight text-white">
        A
      </div>
      <div className="leading-none">
        <div className={`text-lg font-extrabold tracking-tight ${wordmark}`}>
          AGC
        </div>
        <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-brand">
          {subtitle}
        </div>
      </div>
    </div>
  );
}
