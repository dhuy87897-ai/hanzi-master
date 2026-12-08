import { cn } from "@/lib/utils";

/** The the kien dung chung: bo cuc, the, nhan. */
export function Surface({
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-ink-100 bg-white/80 p-5 shadow-card backdrop-blur",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

/** Tieu de khoi noi dung. */
export function SectionTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-ink-900">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** The so lieu nho. */
export function StatTile({
  label,
  value,
  unit,
  tone = "default",
}: {
  label: string;
  value: string | number;
  unit?: string;
  tone?: "default" | "brand" | "warn";
}) {
  const toneClass =
    tone === "brand"
      ? "text-brand-600"
      : tone === "warn"
        ? "text-score-fair"
        : "text-ink-900";
  return (
    <div className="rounded-xl border border-ink-100 bg-white/70 px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-wide text-ink-400">{label}</p>
      <p className={cn("mt-1 text-2xl font-semibold tabular-nums", toneClass)}>
        {value}
        {unit ? <span className="ml-1 text-sm font-medium text-ink-400">{unit}</span> : null}
      </p>
    </div>
  );
}

/** Thanh tien do. */
export function ProgressBar({
  value,
  tone = "brand",
  className,
}: {
  value: number;
  tone?: "brand" | "warn" | "auto";
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const color =
    tone === "warn"
      ? "bg-score-fair"
      : tone === "auto"
        ? pct >= 80
          ? "bg-brand-500"
          : pct >= 40
            ? "bg-score-fair"
            : "bg-score-poor"
        : "bg-brand-500";
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-ink-100", className)}>
      <div className={cn("h-full rounded-full transition-all", color)} style={{ width: `${pct}%` }} />
    </div>
  );
}
