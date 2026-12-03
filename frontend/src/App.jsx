import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Cloud,
  Cpu,
  HeartPulse,
  Loader2,
  RefreshCw,
  Server,
} from "lucide-react";
import CpuUtilizationChart from "./components/CpuUtilizationChart";
import InstancesPanel from "./components/InstancesPanel";
import MetricCard from "./components/MetricCard";
import PhaseTwoRoadmap from "./components/PhaseTwoRoadmap";
import { API_BASE_URL, fetchMonitoringSnapshot } from "./services/api";

const REFRESH_INTERVAL_MS = 15_000;

function deriveSystemHealth({ instances, metrics, health, errors }) {
  if (!instances && !metrics) {
    return {
      label: "Offline",
      detail: "Monitoring API unreachable",
      tone: "danger",
    };
  }

  if (instances && (instances.unhealthy ?? 0) > 0) {
    return {
      label: "Degraded",
      detail: `${instances.unhealthy} unhealthy server${instances.unhealthy > 1 ? "s" : ""}`,
      tone: "danger",
    };
  }

  if (health?.status && health.status !== "ok") {
    return {
      label: "Degraded",
      detail: `API status: ${health.status}`,
      tone: "warning",
    };
  }

  if (instances && (instances.total ?? 0) === 0) {
    return {
      label: "No Servers",
      detail: "0 active instances reported",
      tone: "warning",
    };
  }

  if (instances && instances.healthy === instances.total) {
    return {
      label: "Healthy",
      detail: `All ${instances.total} servers operational`,
      tone: "success",
    };
  }

  if (errors.instances) {
    return {
      label: "Partial",
      detail: "Instance status unavailable",
      tone: "warning",
    };
  }

  return {
    label: "Operational",
    detail: "Monitoring active",
    tone: "success",
  };
}

function getCpuTone(cpuValue) {
  if (typeof cpuValue !== "number" || !Number.isFinite(cpuValue)) {
    return "info";
  }
  if (cpuValue >= 80) return "danger";
  if (cpuValue >= 65) return "warning";
  return "info";
}

export default function App() {
  const [snapshot, setSnapshot] = useState({
    metrics: null,
    instances: null,
    health: null,
    errors: {},
  });
  const [initialLoading, setInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const applySnapshot = useCallback((next, { preservePrevious }) => {
    const hasAnyCoreData = Boolean(next.metrics || next.instances);

    setSnapshot((prev) => ({
      metrics: next.metrics ?? (preservePrevious ? prev.metrics : null),
      instances: next.instances ?? (preservePrevious ? prev.instances : null),
      health: next.health ?? (preservePrevious ? prev.health : null),
      errors: next.errors,
    }));

    if (hasAnyCoreData) {
      setLastUpdated(new Date().toLocaleTimeString());
    }
  }, []);

  const handleManualRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const next = await fetchMonitoringSnapshot();
      applySnapshot(next, { preservePrevious: true });
    } finally {
      setIsRefreshing(false);
    }
  }, [applySnapshot]);

  useEffect(() => {
    let active = true;

    fetchMonitoringSnapshot().then((next) => {
      if (!active) return;
      applySnapshot(next, { preservePrevious: false });
      setInitialLoading(false);
    });

    const intervalId = setInterval(() => {
      fetchMonitoringSnapshot().then((next) => {
        if (!active) return;
        applySnapshot(next, { preservePrevious: true });
      });
    }, REFRESH_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [applySnapshot]);

  const { metrics, instances, health, errors } = snapshot;

  const hasCoreData = Boolean(metrics || instances);
  const coreErrorMessages = [errors.metrics, errors.instances].filter(Boolean);

  const activeServersValue = instances
    ? `${instances.healthy ?? instances.total ?? 0} / ${instances.total ?? 0}`
    : "—";
  const activeServersSub = instances
    ? `${instances.healthy ?? 0} healthy • ${instances.unhealthy ?? 0} unhealthy`
    : "Instance data unavailable";

  const hasCpu =
    typeof metrics?.currentCpu === "number" &&
    Number.isFinite(metrics.currentCpu);
  const currentCpuValue = hasCpu ? `${metrics.currentCpu.toFixed(1)}%` : "—";
  const currentCpuSub =
    metrics?.avgResponseTimeMs != null
      ? `Avg response: ${metrics.avgResponseTimeMs} ms`
      : hasCpu
        ? "Current CPU utilization"
        : "CPU metric unavailable";

  const hasRequests =
    typeof metrics?.totalRequests === "number" &&
    Number.isFinite(metrics.totalRequests);
  const requestCountValue = hasRequests
    ? metrics.totalRequests.toLocaleString()
    : "—";
  const requestCountSub = hasRequests
    ? "Cumulative ALB requests"
    : "Request metric unavailable";

  const systemHealth = deriveSystemHealth({
    instances,
    metrics,
    health,
    errors,
  });

  if (initialLoading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
          <p className="text-sm font-medium text-slate-200">
            Loading cloud infrastructure metrics...
          </p>
          <p className="text-xs text-slate-500">
            Connecting to {API_BASE_URL}
          </p>
        </div>
      </div>
    );
  }

  if (!hasCoreData && coreErrorMessages.length > 0) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-rose-500/30 bg-slate-900/90 p-6 text-center space-y-4">
          <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400 mx-auto">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-semibold text-slate-100">
              Monitoring API Unavailable
            </h1>
            <p className="text-xs text-slate-400">
              Could not load metrics or instance data from{" "}
              <code className="text-slate-300">{API_BASE_URL}</code>.
            </p>
            <p className="text-xs text-rose-300 pt-1">
              {coreErrorMessages[0]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleManualRefresh()}
            disabled={isRefreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 px-4 py-2 text-sm font-semibold text-slate-950 transition cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
            {isRefreshing ? "Retrying..." : "Retry Connection"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-sky-400 shrink-0 mt-0.5">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-50">
                Intelligent Cloud Infrastructure Monitoring &amp; Auto-Scaling System
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Auto-refresh every 15s
                </span>
                {health?.mode && (
                  <>
                    <span className="text-slate-600">•</span>
                    <span>
                      Mode:{" "}
                      <span className="uppercase font-semibold text-sky-400">
                        {health.mode}
                      </span>
                    </span>
                  </>
                )}
                {lastUpdated && (
                  <>
                    <span className="text-slate-600">•</span>
                    <span>Last updated: {lastUpdated}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <button
              type="button"
              onClick={() => void handleManualRefresh()}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/90 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-200 transition cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 text-sky-400 ${isRefreshing ? "animate-spin" : ""}`}
              />
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </header>

        {/* Partial / Refresh Error Banner */}
        {coreErrorMessages.length > 0 && (
          <div
            role="alert"
            className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Partial API error: {coreErrorMessages.join(" | ")}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handleManualRefresh()}
              className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* 4 Core Metric Cards */}
        <section
          aria-label="Key infrastructure metrics"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        >
          <MetricCard
            title="Active Servers"
            value={activeServersValue}
            subtitle={activeServersSub}
            icon={<Server className="w-5 h-5" />}
            tone={instances ? "success" : "warning"}
          />
          <MetricCard
            title="Current CPU %"
            value={currentCpuValue}
            subtitle={currentCpuSub}
            icon={<Cpu className="w-5 h-5" />}
            tone={getCpuTone(metrics?.currentCpu)}
            progress={hasCpu ? metrics.currentCpu : null}
          />
          <MetricCard
            title="Request Count"
            value={requestCountValue}
            subtitle={requestCountSub}
            icon={<Activity className="w-5 h-5" />}
            tone="info"
          />
          <MetricCard
            title="System Health"
            value={systemHealth.label}
            subtitle={systemHealth.detail}
            icon={<HeartPulse className="w-5 h-5" />}
            tone={systemHealth.tone}
          />
        </section>

        {/* CPU Line Chart + Instance List */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <CpuUtilizationChart
              cpuSeries={metrics?.cpu}
              currentCpu={metrics?.currentCpu}
              unavailableMessage={errors.metrics}
            />
          </div>
          <div>
            <InstancesPanel
              instancesData={instances}
              unavailableMessage={errors.instances}
            />
          </div>
        </div>

        {/* Phase 2 Roadmap */}
        <PhaseTwoRoadmap />
      </div>
    </div>
  );
}
