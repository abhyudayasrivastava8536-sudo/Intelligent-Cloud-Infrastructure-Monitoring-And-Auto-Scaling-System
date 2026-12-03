import { AlertCircle, Cpu } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const cpuValue = payload[0]?.value;

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-950/95 px-3 py-2 shadow-lg">
      <p className="text-xs text-slate-400 mb-0.5">{label}</p>
      <p className="text-sm font-semibold text-sky-400 tabular-nums">
        CPU: {cpuValue != null ? `${Number(cpuValue).toFixed(1)}%` : "—"}
      </p>
    </div>
  );
}

export default function CpuUtilizationChart({
  cpuSeries,
  currentCpu,
  unavailableMessage,
}) {
  const hasSeries = Array.isArray(cpuSeries) && cpuSeries.length > 0;

  return (
    <section className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-5 sm:p-6 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              CPU Utilization
            </h2>
            <p className="text-xs text-slate-400">
              Time-series percentage across monitored instances
            </p>
          </div>
        </div>

        {typeof currentCpu === "number" && Number.isFinite(currentCpu) && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/25 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300 tabular-nums">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
            Latest: {currentCpu.toFixed(1)}%
          </span>
        )}
      </div>

      {unavailableMessage && !hasSeries ? (
        <div className="flex-1 min-h-[270px] rounded-xl border border-dashed border-slate-800 bg-slate-950/50 flex flex-col items-center justify-center text-center p-6 gap-2">
          <AlertCircle className="w-6 h-6 text-amber-400" />
          <p className="text-sm font-medium text-slate-300">
            CPU metrics unavailable
          </p>
          <p className="text-xs text-slate-500 max-w-sm">
            {unavailableMessage}
          </p>
        </div>
      ) : !hasSeries ? (
        <div className="flex-1 min-h-[270px] rounded-xl border border-dashed border-slate-800 bg-slate-950/50 flex flex-col items-center justify-center text-center p-6 gap-1">
          <p className="text-sm font-medium text-slate-300">
            No CPU data points yet
          </p>
          <p className="text-xs text-slate-500">
            Data will appear automatically once the API reports CPU samples.
          </p>
        </div>
      ) : (
        <div className="w-full h-[270px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={cpuSeries}
              margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#1e293b"
                vertical={false}
              />
              <XAxis
                dataKey="time"
                stroke="#64748b"
                tick={{ fill: "#94a3b8", fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: "#1e293b" }}
              />
              <YAxis
                domain={[0, 100]}
                unit="%"
                stroke="#64748b"
                tick={{ fill: "#94a3b8", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={<ChartTooltip />}
                cursor={{ stroke: "#334155", strokeWidth: 1 }}
              />
              <Line
                type="monotone"
                dataKey="value"
                name="CPU %"
                stroke="#38bdf8"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "#38bdf8", strokeWidth: 0 }}
                activeDot={{
                  r: 5,
                  fill: "#38bdf8",
                  stroke: "#0f172a",
                  strokeWidth: 2,
                }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
