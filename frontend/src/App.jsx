import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Cpu,
  DollarSign,
  Flame,
  HardDrive,
  Pause,
  Play,
  RefreshCw,
  Server,
  Sliders,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  fetchDashboardData,
  saveScalingRules,
  toggleTrafficSimulation,
} from "./services/api";

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [ruleForm, setRuleForm] = useState(null);
  const [savingRules, setSavingRules] = useState(false);

  async function loadData() {
    try {
      setError("");
      const result = await fetchDashboardData();
      setData(result);
      setRuleForm((prev) => prev || result.rules);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setError(err.message || "Failed to connect to monitoring API.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(loadData, 3000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  async function handleToggleTraffic() {
    if (!data) return;
    await toggleTrafficSimulation(!data.metrics.highTraffic);
    loadData();
  }

  async function handleSaveRules(e) {
    e.preventDefault();
    setSavingRules(true);
    try {
      const updated = await saveScalingRules(ruleForm);
      setRuleForm(updated);
      await loadData();
    } finally {
      setSavingRules(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <p className="text-lg">Loading cloud infrastructure metrics...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center gap-4 p-6">
        <AlertTriangle className="w-10 h-10 text-red-400" />
        <p className="text-red-300">{error || "No data available."}</p>
        <button
          onClick={loadData}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  const { health, instances, metrics, scalingEvents, alerts } = data;
  const activeAlarms = alerts.filter((a) => a.state === "ALARM");

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Intelligent Cloud Infrastructure Monitoring
            </h1>
            <p className="text-sm text-slate-400">
              Mode:{" "}
              <span className="uppercase font-semibold text-blue-400">
                {health.mode}
              </span>{" "}
              • Last updated: {lastUpdated}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {health.mode === "mock" && (
              <button
                onClick={handleToggleTraffic}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
                  metrics.highTraffic
                    ? "bg-red-600 hover:bg-red-500 text-white"
                    : "bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40"
                }`}
              >
                <Flame className="w-4 h-4" />
                {metrics.highTraffic ? "Stop High Traffic" : "Simulate High Traffic"}
              </button>
            )}

            <button
              onClick={() => setAutoRefresh((prev) => !prev)}
              className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm border border-slate-700"
            >
              {autoRefresh ? (
                <>
                  <Pause className="w-4 h-4 text-emerald-400" /> Live (3s)
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 text-slate-400" /> Paused
                </>
              )}
            </button>

            <button
              onClick={loadData}
              className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm border border-slate-700"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </header>

        {/* Active Alarm Banner */}
        {activeAlarms.length > 0 && (
          <div className="bg-red-500/15 border border-red-500/40 rounded-xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
              <p className="text-sm text-red-200">
                <span className="font-semibold">Active Alarm:</span>{" "}
                {activeAlarms.map((a) => `${a.alarmName} (${a.threshold})`).join(", ")} — Auto-scaling policy engaged.
              </p>
            </div>
            <span className="text-xs font-bold uppercase px-2.5 py-1 rounded bg-red-500/30 text-red-200">
              ALARM
            </span>
          </div>
        )}

        {/* Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard
            icon={<Server className="w-5 h-5 text-emerald-400" />}
            label="Active Instances"
            value={`${instances.healthy} / ${instances.total}`}
            sub={`${instances.unhealthy} unhealthy`}
          />
          <StatCard
            icon={<Cpu className="w-5 h-5 text-blue-400" />}
            label="Current CPU"
            value={`${metrics.currentCpu}%`}
            sub={`Latency: ${metrics.avgResponseTimeMs} ms`}
          />
          <StatCard
            icon={<HardDrive className="w-5 h-5 text-cyan-400" />}
            label="Memory Usage"
            value={`${metrics.currentMemory ?? 0}%`}
            sub={`Network: ${metrics.currentNetworkMbps ?? 0} MB/s`}
          />
          <StatCard
            icon={<Activity className="w-5 h-5 text-purple-400" />}
            label="Total Requests"
            value={metrics.totalRequests.toLocaleString()}
            sub="ALB Request Count"
          />
          <StatCard
            icon={<DollarSign className="w-5 h-5 text-amber-400" />}
            label="Est. Cost Saved"
            value={metrics.cost ? `$${metrics.cost.savedMonthly}/mo` : "—"}
            sub={
              metrics.cost
                ? `${metrics.cost.savingsPercent}% saved vs peak`
                : "Auto-scaling efficiency"
            }
          />
        </section>

        {/* Charts */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="CPU & Memory Utilization (%)">
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart
                data={metrics.cpu.map((point, idx) => ({
                  time: point.time,
                  cpu: point.value,
                  memory: metrics.memory?.[idx]?.value ?? 0,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" unit="%" domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="cpu"
                  name="CPU %"
                  stroke="#38bdf8"
                  fill="#38bdf8"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="memory"
                  name="Memory %"
                  stroke="#22d3ee"
                  fill="#22d3ee"
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Incoming Requests (ALB)">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={metrics.requests}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  name="Requests"
                  stroke="#a855f7"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </section>

        {/* Instances, Alerts & Scaling Rules */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h2 className="text-lg font-semibold mb-4">EC2 Instances</h2>
            <div className="space-y-3">
              {instances.instances.map((inst) => (
                <div
                  key={inst.id}
                  className="flex items-center justify-between bg-slate-950/60 border border-slate-800 rounded-lg p-3"
                >
                  <div>
                    <p className="font-medium">{inst.name}</p>
                    <p className="text-xs text-slate-400">
                      {inst.id} • {inst.az}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      inst.status === "healthy"
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-red-500/15 text-red-400"
                    }`}
                  >
                    {inst.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h2 className="text-lg font-semibold mb-4">CloudWatch Alerts</h2>
            <div className="space-y-3">
              {alerts.map((alert) => (
                <div
                  key={alert.alarmName}
                  className="flex items-center justify-between bg-slate-950/60 border border-slate-800 rounded-lg p-3"
                >
                  <div>
                    <p className="font-medium">{alert.alarmName}</p>
                    <p className="text-xs text-slate-400">
                      Threshold: {alert.threshold}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      alert.state === "OK"
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-red-500/15 text-red-400"
                    }`}
                  >
                    {alert.state}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Live Auto-Scaling Rules */}
          {ruleForm && (
            <form
              onSubmit={handleSaveRules}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-center gap-2 mb-2">
                <Sliders className="w-4 h-4 text-blue-400" />
                <h2 className="text-lg font-semibold">Auto-Scaling Rules</h2>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <label className="space-y-1">
                  <span className="text-xs text-slate-400">Scale Out CPU (%)</span>
                  <input
                    type="number"
                    value={ruleForm.scaleOutCpu}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, scaleOutCpu: e.target.value })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-400">Scale In CPU (%)</span>
                  <input
                    type="number"
                    value={ruleForm.scaleInCpu}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, scaleInCpu: e.target.value })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-400">Min Instances</span>
                  <input
                    type="number"
                    value={ruleForm.minInstances}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, minInstances: e.target.value })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-400">Max Instances</span>
                  <input
                    type="number"
                    value={ruleForm.maxInstances}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, maxInstances: e.target.value })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={savingRules}
                className="w-full mt-2 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-semibold disabled:opacity-50"
              >
                {savingRules ? "Updating..." : "Apply Rules"}
              </button>
            </form>
          )}
        </section>

        {/* Scaling Events */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-blue-400" />
            <h2 className="text-lg font-semibold">Auto-Scaling Activity Log</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Action</th>
                  <th className="py-2 pr-4">Capacity</th>
                  <th className="py-2">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {scalingEvents.map((event, index) => (
                  <tr key={index}>
                    <td className="py-3 pr-4 text-slate-300">
                      {new Date(event.time).toLocaleTimeString()}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          event.action === "SCALE_OUT"
                            ? "bg-blue-500/15 text-blue-400"
                            : "bg-amber-500/15 text-amber-400"
                        }`}
                      >
                        {event.action}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-300">
                      {event.instancesBefore} → {event.instancesAfter}
                    </td>
                    <td className="py-3 text-slate-400">{event.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sub }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-400">{label}</span>
        {icon}
      </div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-slate-500">{sub}</p>
    </div>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <h2 className="text-lg font-semibold mb-4">{title}</h2>
      {children}
    </div>
  );
}