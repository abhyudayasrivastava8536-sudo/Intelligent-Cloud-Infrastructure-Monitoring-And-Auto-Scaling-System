import { BellRing, Clock, Layers } from "lucide-react";

const UPCOMING_ITEMS = [
  {
    icon: <Layers className="w-4 h-4 text-sky-400" />,
    title: "Automated EC2 Scaling",
    description: "Target-tracking scale-out & scale-in policies",
  },
  {
    icon: <BellRing className="w-4 h-4 text-amber-400" />,
    title: "CloudWatch Alarms",
    description: "Threshold-based high CPU alerts and notifications",
  },
  {
    icon: <Clock className="w-4 h-4 text-violet-400" />,
    title: "Scaling Audit Log",
    description: "Real-time history of instance capacity changes",
  },
];

export default function PhaseTwoRoadmap() {
  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/50 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 className="text-sm sm:text-base font-semibold text-slate-100">
          Phase 2 Coming Next: Auto-Scaling &amp; Alarms
        </h2>
        <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
          Roadmap
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {UPCOMING_ITEMS.map((item) => (
          <div
            key={item.title}
            className="flex items-start gap-3 rounded-xl border border-slate-800/80 bg-slate-950/50 px-3.5 py-3"
          >
            <div className="mt-0.5 shrink-0">{item.icon}</div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-200">
                {item.title}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
