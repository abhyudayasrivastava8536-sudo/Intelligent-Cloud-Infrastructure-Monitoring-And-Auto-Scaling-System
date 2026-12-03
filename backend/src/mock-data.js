const now = new Date();
const timeLabel = (date) =>
  date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });

const recentTimes = [10, 5, 0].map((minutesAgo) => {
  const date = new Date(now.getTime() - minutesAgo * 60_000);
  return { date, label: timeLabel(date) };
});

const instances = [
  { id: "i-001", name: "Server 1", status: "healthy", az: "ap-south-1a" },
  { id: "i-002", name: "Server 2", status: "healthy", az: "ap-south-1b" },
];

const metrics = {
  currentCpu: 34.5,
  totalRequests: 420,
  avgResponseTimeMs: 118,
  cpu: recentTimes.map((point, index) => ({
    time: point.label,
    value: [28.4, 31.2, 34.5][index],
  })),
  requests: recentTimes.map((point, index) => ({
    time: point.label,
    value: [180, 200, 240][index],
  })),
};

const scalingEvents = [
  {
    time: new Date(now.getTime() - 15 * 60_000).toISOString(),
    action: "SCALE_OUT",
    reason: "CPUUtilization > 70%",
    instancesBefore: 2,
    instancesAfter: 3,
  },
];

const alerts = [
  {
    alarmName: "HighCPUAlarm",
    state: "OK",
    threshold: "> 70%",
    updatedAt: now.toISOString(),
  },
];

module.exports = {
  getAlerts: () => alerts,
  getInstances: () => ({
    total: instances.length,
    healthy: instances.filter((instance) => instance.status === "healthy").length,
    unhealthy: instances.filter((instance) => instance.status !== "healthy").length,
    instances,
  }),
  getMetrics: () => metrics,
  getScalingEvents: () => scalingEvents,
};
