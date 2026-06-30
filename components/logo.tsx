export default function Logo({
  subtitle = "GROUP",
  variant = "light",
  size = "md",
}: {
  subtitle?: string;
  variant?: "light" | "dark";
  size?: "md" | "lg";
}) {
  const wordmark = variant === "light" ? "text-white" : "text-ink";
  const lg = size === "lg";
  return (
    <div className={`flex items-center ${lg ? "gap-3.5" : "gap-2.5"}`}>
      <div
        className={`grid place-items-center rounded-lg bg-brand font-extrabold tracking-tight text-white ${
          lg ? "h-14 w-14 text-2xl" : "h-9 w-9 text-base"
        }`}
      >
        A
      </div>
      <div className="leading-none">
        <div
          className={`font-extrabold tracking-tight ${wordmark} ${
            lg ? "text-3xl" : "text-lg"
          }`}
        >
          AGC
        </div>
        <div
          className={`font-semibold uppercase text-brand ${
            lg
              ? "mt-1.5 text-xs tracking-[0.22em]"
              : "mt-1 text-[10px] tracking-[0.18em]"
          }`}
        >
          {subtitle}
        </div>
      </div>
    </div>
  );
}
