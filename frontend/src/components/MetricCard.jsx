const TONE_STYLES = {
  default: {
    iconWrap: "bg-slate-800/80 text-slate-300 border-slate-700/70",
    value: "text-slate-50",
    bar: "bg-sky-400",
  },
  info: {
    iconWrap: "bg-sky-500/10 text-sky-400 border-sky-500/20",
    value: "text-slate-50",
    bar: "bg-sky-400",
  },
  success: {
    iconWrap: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    value: "text-emerald-400",
    bar: "bg-emerald-400",
  },
  warning: {
    iconWrap: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    value: "text-amber-300",
    bar: "bg-amber-400",
  },
  danger: {
    iconWrap: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    value: "text-rose-400",
    bar: "bg-rose-400",
  },
};

export default function MetricCard({
  title,
  value,
  subtitle,
  icon,
  tone = "default",
  progress = null,
}) {
  const styles = TONE_STYLES[tone] || TONE_STYLES.default;
  const clampedProgress =
    typeof progress === "number" && Number.isFinite(progress)
      ? Math.min(100, Math.max(0, progress))
      : null;

  return (
    <article className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-5 shadow-sm transition-colors hover:border-slate-700/90 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <p
            className={`text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums ${styles.value}`}
          >
            {value}
          </p>
        </div>
        <div
          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${styles.iconWrap}`}
        >
          {icon}
        </div>
      </div>

      <div className="space-y-2">
        {clampedProgress !== null && (
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${styles.bar}`}
              style={{ width: `${clampedProgress}%` }}
            />
          </div>
        )}
        <p className="text-xs text-slate-400 truncate">{subtitle}</p>
      </div>
    </article>
  );
}
