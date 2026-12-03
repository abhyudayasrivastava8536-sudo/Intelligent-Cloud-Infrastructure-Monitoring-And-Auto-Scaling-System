import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 10000,
});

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