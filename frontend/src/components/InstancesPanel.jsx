import { AlertCircle, Server } from "lucide-react";

export default function InstancesPanel({ instancesData, unavailableMessage }) {
  const list = Array.isArray(instancesData?.instances)
    ? instancesData.instances
    : [];

  return (
    <section className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-5 sm:p-6 flex flex-col">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Server className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Active Instances
            </h2>
            <p className="text-xs text-slate-400">
              EC2 targets from{" "}
              <code className="text-slate-300">/api/instances</code>
            </p>
          </div>
        </div>

        {instancesData && (
          <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-300 tabular-nums">
            {instancesData.healthy ?? 0}/{instancesData.total ?? list.length} up
          </span>
        )}
      </div>

      {unavailableMessage && !instancesData ? (
        <div className="flex-1 min-h-[220px] rounded-xl border border-dashed border-slate-800 bg-slate-950/50 flex flex-col items-center justify-center text-center p-5 gap-2">
          <AlertCircle className="w-6 h-6 text-amber-400" />
          <p className="text-sm font-medium text-slate-300">
            Instance data unavailable
          </p>
          <p className="text-xs text-slate-500">{unavailableMessage}</p>
        </div>
      ) : list.length === 0 ? (
        <div className="flex-1 min-h-[220px] rounded-xl border border-dashed border-slate-800 bg-slate-950/50 flex flex-col items-center justify-center text-center p-5 gap-1">
          <p className="text-sm font-medium text-slate-300">
            No instances reported
          </p>
          <p className="text-xs text-slate-500">
            Registered servers will appear here once active.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {list.map((instance) => {
            const isHealthy = instance.status === "healthy";
            return (
              <div
                key={instance.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-100 truncate">
                    {instance.name || instance.id}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {instance.id}
                    {instance.az ? ` • ${instance.az}` : ""}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 shrink-0 rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                    isHealthy
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                      : "bg-rose-500/15 text-rose-300 border border-rose-500/25"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isHealthy ? "bg-emerald-400" : "bg-rose-400"
                    }`}
                  />
                  {instance.status || "unknown"}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
