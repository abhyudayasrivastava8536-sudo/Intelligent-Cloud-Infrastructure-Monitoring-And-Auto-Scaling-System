import axios from "axios";

const rawBaseUrl = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export const API_BASE_URL = rawBaseUrl.endsWith("/api")
  ? rawBaseUrl
  : `${rawBaseUrl}/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

function formatApiError(error, fallbackMessage) {
  if (error?.response?.data?.error) {
    return error.response.data.error;
  }
  if (error?.code === "ECONNABORTED") {
    return "Request timed out while contacting the monitoring API.";
  }
  if (error?.message) {
    return error.message;
  }
  return fallbackMessage;
}

export async function fetchMetrics() {
  const { data } = await api.get("/metrics");
  return data;
}

export async function fetchInstances() {
  const { data } = await api.get("/instances");
  return data;
}

export async function fetchHealth() {
  const { data } = await api.get("/health");
  return data;
}

/**
 * Fetches metrics, instances, and optional health status independently so a
 * single unavailable endpoint does not discard data from healthy endpoints.
 */
export async function fetchMonitoringSnapshot() {
  const [metricsResult, instancesResult, healthResult] =
    await Promise.allSettled([
      fetchMetrics(),
      fetchInstances(),
      fetchHealth(),
    ]);

  const metrics =
    metricsResult.status === "fulfilled" ? metricsResult.value : null;
  const instances =
    instancesResult.status === "fulfilled" ? instancesResult.value : null;
  const health = healthResult.status === "fulfilled" ? healthResult.value : null;

  const errors = {};
  if (metricsResult.status === "rejected") {
    errors.metrics = formatApiError(
      metricsResult.reason,
      "Failed to fetch metrics from /api/metrics.",
    );
  }
  if (instancesResult.status === "rejected") {
    errors.instances = formatApiError(
      instancesResult.reason,
      "Failed to fetch instances from /api/instances.",
    );
  }
  if (healthResult.status === "rejected") {
    errors.health = formatApiError(
      healthResult.reason,
      "Failed to fetch API health from /api/health.",
    );
  }

  return { metrics, instances, health, errors };
}

export async function fetchDashboardData() {
  const [health, instances, metrics, scalingEvents, alerts, rules] =
    await Promise.all([
      api.get("/health"),
      api.get("/instances"),
      api.get("/metrics"),
      api.get("/scaling-events"),
      api.get("/alerts"),
      api.get("/rules"),
    ]);

  return {
    health: health.data,
    instances: instances.data,
    metrics: metrics.data,
    scalingEvents: scalingEvents.data,
    alerts: alerts.data,
    rules: rules.data,
  };
}

export async function toggleTrafficSimulation(highTraffic) {
  const { data } = await api.post("/simulate", { highTraffic });
  return data;
}

export async function saveScalingRules(rules) {
  const { data } = await api.post("/rules", rules);
  return data;
}
