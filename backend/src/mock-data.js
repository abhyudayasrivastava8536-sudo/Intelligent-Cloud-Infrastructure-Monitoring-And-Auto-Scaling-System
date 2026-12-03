const { isDbConnected } = require("./db");
const ScalingEvent = require("./models/ScalingEvent");

const AZS = ["ap-south-1a", "ap-south-1b", "ap-south-1c"];

const state = {
  highTraffic: false,
  rules: {
    scaleOutCpu: 70,
    scaleInCpu: 30,
    minInstances: 2,
    maxInstances: 5,
  },
  instances: [
    { id: "i-001", name: "Server 1", status: "healthy", az: "ap-south-1a" },
    { id: "i-002", name: "Server 2", status: "healthy", az: "ap-south-1b" },
  ],
  nextInstanceNum: 3,
  currentCpu: 34.5,
  currentMemory: 46.2,
  currentNetworkMbps: 24.5,
  totalRequests: 420,
  avgResponseTimeMs: 118,
  cpuHistory: [],
  memoryHistory: [],
  requestHistory: [],
  scalingEvents: [
    {
      time: new Date(Date.now() - 15 * 60_000).toISOString(),
      action: "SCALE_OUT",
      reason: "CPUUtilization > 70%",
      instancesBefore: 1,
      instancesAfter: 2,
    },
  ],
  alerts: [
    {
      alarmName: "HighCPUAlarm",
      state: "OK",
      threshold: "> 70%",
      updatedAt: new Date().toISOString(),
    },
    {
      alarmName: "HighMemoryAlarm",
      state: "OK",
      threshold: "> 80%",
      updatedAt: new Date().toISOString(),
    },
  ],
};

function timeLabel(date = new Date()) {
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

// Seed initial 6 data points
for (let i = 5; i >= 0; i--) {
  const label = timeLabel(new Date(Date.now() - i * 5000));
  state.cpuHistory.push({
    time: label,
    value: Number((28 + Math.random() * 10).toFixed(1)),
  });
  state.memoryHistory.push({
    time: label,
    value: Number((42 + Math.random() * 8).toFixed(1)),
  });
  state.requestHistory.push({
    time: label,
    value: Math.round(180 + Math.random() * 70),
  });
}

function recordScalingEvent(event) {
  state.scalingEvents.unshift(event);
  state.scalingEvents = state.scalingEvents.slice(0, 15);

  if (isDbConnected()) {
    ScalingEvent.create(event).catch((err) =>
      console.error("Failed to persist scaling event:", err.message),
    );
  }
}

function tickSimulation() {
  const targetCpu = state.highTraffic
    ? Math.max(55, 92 - (state.instances.length - 2) * 10)
    : 24;

  // Move current CPU smoothly toward target
  const delta = (targetCpu - state.currentCpu) * 0.45 + (Math.random() * 6 - 3);
  state.currentCpu = Number(
    Math.min(99, Math.max(8, state.currentCpu + delta)).toFixed(1),
  );

  const targetMem = state.highTraffic ? 78 : 44;
  state.currentMemory = Number(
    Math.min(
      95,
      Math.max(
        20,
        state.currentMemory +
          (targetMem - state.currentMemory) * 0.35 +
          (Math.random() * 4 - 2),
      ),
    ).toFixed(1),
  );

  const reqs = state.highTraffic
    ? Math.round(550 + Math.random() * 250)
    : Math.round(150 + Math.random() * 90);
  state.totalRequests += reqs;
  state.currentNetworkMbps = Number((reqs * 0.14).toFixed(1));
  state.avgResponseTimeMs = Math.round(
    state.highTraffic ? 180 + state.currentCpu * 2.1 : 95 + state.currentCpu * 0.8,
  );

  const label = timeLabel();
  state.cpuHistory = [
    ...state.cpuHistory.slice(-11),
    { time: label, value: state.currentCpu },
  ];
  state.memoryHistory = [
    ...state.memoryHistory.slice(-11),
    { time: label, value: state.currentMemory },
  ];
  state.requestHistory = [
    ...state.requestHistory.slice(-11),
    { time: label, value: reqs },
  ];

  // Evaluate Alarms
  const nowIso = new Date().toISOString();
  state.alerts[0].threshold = `> ${state.rules.scaleOutCpu}%`;
  state.alerts[0].state =
    state.currentCpu > state.rules.scaleOutCpu ? "ALARM" : "OK";
  state.alerts[0].updatedAt = nowIso;

  state.alerts[1].state = state.currentMemory > 80 ? "ALARM" : "OK";
  state.alerts[1].updatedAt = nowIso;

  // Evaluate Auto-Scaling Rules
  if (
    state.currentCpu > state.rules.scaleOutCpu &&
    state.instances.length < state.rules.maxInstances
  ) {
    const before = state.instances.length;
    const num = state.nextInstanceNum++;
    state.instances.push({
      id: `i-00${num}`,
      name: `Server ${num}`,
      status: "healthy",
      az: AZS[(num - 1) % AZS.length],
    });
    recordScalingEvent({
      time: nowIso,
      action: "SCALE_OUT",
      reason: `CPUUtilization (${state.currentCpu}%) > ${state.rules.scaleOutCpu}%`,
      instancesBefore: before,
      instancesAfter: state.instances.length,
    });
  } else if (
    state.currentCpu < state.rules.scaleInCpu &&
    state.instances.length > state.rules.minInstances
  ) {
    const before = state.instances.length;
    state.instances.pop();
    recordScalingEvent({
      time: nowIso,
      action: "SCALE_IN",
      reason: `CPUUtilization (${state.currentCpu}%) < ${state.rules.scaleInCpu}%`,
      instancesBefore: before,
      instancesAfter: state.instances.length,
    });
  }
}

function getCostSummary() {
  const hourlyRatePerInstance = 0.0116; // t3.micro approximate USD/hr
  const activeCount = state.instances.length;
  const maxCount = state.rules.maxInstances;
  const currentMonthly = Number(
    (activeCount * hourlyRatePerInstance * 730).toFixed(2),
  );
  const peakMonthly = Number(
    (maxCount * hourlyRatePerInstance * 730).toFixed(2),
  );
  const savedMonthly = Number(
    Math.max(0, peakMonthly - currentMonthly).toFixed(2),
  );
  const savingsPercent =
    peakMonthly > 0 ? Math.round((savedMonthly / peakMonthly) * 100) : 0;

  return { currentMonthly, peakMonthly, savedMonthly, savingsPercent };
}

module.exports = {
  getAlerts: () => state.alerts,
  getInstances: () => ({
    total: state.instances.length,
    healthy: state.instances.filter((i) => i.status === "healthy").length,
    unhealthy: state.instances.filter((i) => i.status !== "healthy").length,
    instances: state.instances,
  }),
  getMetrics: () => {
    tickSimulation();
    return {
      currentCpu: state.currentCpu,
      currentMemory: state.currentMemory,
      currentNetworkMbps: state.currentNetworkMbps,
      totalRequests: state.totalRequests,
      avgResponseTimeMs: state.avgResponseTimeMs,
      highTraffic: state.highTraffic,
      cost: getCostSummary(),
      cpu: state.cpuHistory,
      memory: state.memoryHistory,
      requests: state.requestHistory,
    };
  },
  getScalingEvents: async () => {
    if (isDbConnected()) {
      const docs = await ScalingEvent.find().sort({ time: -1 }).limit(15).lean();
      if (docs.length > 0) return docs;
    }
    return state.scalingEvents;
  },
  getRules: () => state.rules,
  updateRules: (newRules) => {
    state.rules = {
      scaleOutCpu: Math.min(
        95,
        Math.max(40, Number(newRules.scaleOutCpu) || state.rules.scaleOutCpu),
      ),
      scaleInCpu: Math.min(
        60,
        Math.max(10, Number(newRules.scaleInCpu) || state.rules.scaleInCpu),
      ),
      minInstances: Math.min(
        4,
        Math.max(1, Number(newRules.minInstances) || state.rules.minInstances),
      ),
      maxInstances: Math.min(
        10,
        Math.max(2, Number(newRules.maxInstances) || state.rules.maxInstances),
      ),
    };
    return state.rules;
  },
  setHighTraffic: (enabled) => {
    state.highTraffic = Boolean(enabled);
    return { highTraffic: state.highTraffic };
  },
};