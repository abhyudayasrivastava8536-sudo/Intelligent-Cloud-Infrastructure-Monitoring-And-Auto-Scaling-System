const {
  AutoScalingClient,
  DescribeAutoScalingGroupsCommand,
  DescribeScalingActivitiesCommand,
} = require("@aws-sdk/client-auto-scaling");
const {
  CloudWatchClient,
  DescribeAlarmsCommand,
  GetMetricStatisticsCommand,
} = require("@aws-sdk/client-cloudwatch");
const {
  ElasticLoadBalancingV2Client,
  DescribeTargetHealthCommand,
} = require("@aws-sdk/client-elastic-load-balancing-v2");
const metricsConfig = require("../../monitoring/metrics-config.json");

const region = process.env.AWS_REGION || "ap-south-1";
const autoScaling = new AutoScalingClient({ region });
const cloudWatch = new CloudWatchClient({ region });
const loadBalancing = new ElasticLoadBalancingV2Client({ region });

function requireSetting(name) {
  const value = process.env[name];
  if (!value) {
    const error = new Error(`Set ${name} to use live AWS data.`);
    error.statusCode = 503;
    throw error;
  }
  return value;
}

function getTimeLabel(date) {
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

function isHealthy(instance) {
  return instance.LifecycleState === "InService" &&
    instance.HealthStatus === "Healthy";
}

async function getInstances() {
  const response = await autoScaling.send(
    new DescribeAutoScalingGroupsCommand({
      AutoScalingGroupNames: [requireSetting("AUTO_SCALING_GROUP_NAME")],
    }),
  );
  const group = response.AutoScalingGroups?.[0];
  if (!group) {
    throw new Error("The configured Auto Scaling group was not found.");
  }

  const targetHealth = process.env.TARGET_GROUP_ARN
    ? await loadBalancing.send(
        new DescribeTargetHealthCommand({
          TargetGroupArn: process.env.TARGET_GROUP_ARN,
        }),
      )
    : undefined;
  const healthById = new Map(
    (targetHealth?.TargetHealthDescriptions || []).map((target) => [
      target.Target?.Id,
      target.TargetHealth?.State === "healthy",
    ]),
  );
  const instances = (group.Instances || []).map((instance, index) => {
    const healthy = healthById.has(instance.InstanceId)
      ? healthById.get(instance.InstanceId)
      : isHealthy(instance);
    return {
      id: instance.InstanceId,
      name: `Server ${index + 1}`,
      status: healthy ? "healthy" : "unhealthy",
      az: instance.AvailabilityZone,
    };
  });
  const healthy = instances.filter((instance) => instance.status === "healthy").length;

  return {
    total: instances.length,
    healthy,
    unhealthy: instances.length - healthy,
    instances,
  };
}

async function getMetric(namespace, metricName, dimensions, periodSeconds, stat) {
  const endTime = new Date();
  const startTime = new Date(endTime.getTime() - 60 * 60_000);
  const response = await cloudWatch.send(
    new GetMetricStatisticsCommand({
      Namespace: namespace,
      MetricName: metricName,
      Dimensions: dimensions,
      StartTime: startTime,
      EndTime: endTime,
      Period: periodSeconds,
      Statistics: [stat],
    }),
  );
  return (response.Datapoints || [])
    .filter((point) => point.Timestamp && Number.isFinite(point[stat]))
    .sort((left, right) => left.Timestamp - right.Timestamp)
    .map((point) => ({ timestamp: point.Timestamp, value: point[stat] }));
}

function combineByTime(series) {
  const valuesByTime = new Map();
  for (const point of series.flat()) {
    const key = point.timestamp.toISOString();
    const entry = valuesByTime.get(key) || { timestamp: point.timestamp, values: [] };
    entry.values.push(point.value);
    valuesByTime.set(key, entry);
  }
  return [...valuesByTime.values()]
    .sort((left, right) => left.timestamp - right.timestamp)
    .map((point) => ({
      timestamp: point.timestamp,
      value: point.values.reduce((sum, value) => sum + value, 0) / point.values.length,
    }));
}

async function getMetrics() {
  const instanceIds = (process.env.EC2_INSTANCE_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  const cpuSeries = await Promise.all(
    instanceIds.map((instanceId) =>
      getMetric(
        metricsConfig.ec2.namespace,
        "CPUUtilization",
        [{ Name: "InstanceId", Value: instanceId }],
        metricsConfig.ec2.periodSeconds,
        metricsConfig.ec2.stat,
      ),
    ),
  );
  const cpu = combineByTime(cpuSeries);
  const loadBalancer = process.env.ALB_DIMENSION;
  const albDimension = loadBalancer
    ? [{ Name: "LoadBalancer", Value: loadBalancer }]
    : undefined;
  const requestPoints = albDimension
    ? await getMetric(
        metricsConfig.alb.namespace,
        "RequestCount",
        albDimension,
        metricsConfig.alb.periodSeconds,
        "Sum",
      )
    : [];
  const responsePoints = albDimension
    ? await getMetric(
        metricsConfig.alb.namespace,
        "TargetResponseTime",
        albDimension,
        metricsConfig.alb.periodSeconds,
        "Average",
      )
    : [];
  const latestCpu = cpu[cpu.length - 1]?.value ?? 0;
  const avgResponseTime = responsePoints.length
    ? responsePoints.reduce((sum, point) => sum + point.value, 0) /
      responsePoints.length
    : 0;

  return {
    currentCpu: Number(latestCpu.toFixed(1)),
    totalRequests: Math.round(
      requestPoints.reduce((sum, point) => sum + point.value, 0),
    ),
    avgResponseTimeMs: Math.round(avgResponseTime * 1000),
    cpu: cpu.map((point) => ({
      time: getTimeLabel(point.timestamp),
      value: Number(point.value.toFixed(1)),
    })),
    requests: requestPoints.map((point) => ({
      time: getTimeLabel(point.timestamp),
      value: Math.round(point.value),
    })),
  };
}

async function getScalingEvents() {
  const response = await autoScaling.send(
    new DescribeScalingActivitiesCommand({
      AutoScalingGroupName: requireSetting("AUTO_SCALING_GROUP_NAME"),
      MaxRecords: 20,
    }),
  );
  return (response.Activities || []).map((activity) => {
    const capacityChange = activity.Cause?.match(
      /desired capacity from (\d+) to (\d+)/i,
    );
    const instancesBefore = capacityChange ? Number(capacityChange[1]) : 0;
    const instancesAfter = capacityChange ? Number(capacityChange[2]) : 0;
    return {
      time: activity.StartTime?.toISOString() || new Date().toISOString(),
      action: instancesAfter >= instancesBefore ? "SCALE_OUT" : "SCALE_IN",
      reason: activity.Cause || activity.Description || "Auto Scaling activity",
      instancesBefore,
      instancesAfter,
    };
  });
}

async function getAlerts() {
  const response = await cloudWatch.send(
    new DescribeAlarmsCommand({ MaxRecords: 100 }),
  );
  return (response.MetricAlarms || []).map((alarm) => {
    const threshold = Number(alarm.Threshold);
    const operator = alarm.ComparisonOperator?.includes("LessThan")
      ? "<"
      : ">";
    return {
      alarmName: alarm.AlarmName,
      state: alarm.StateValue,
      threshold: `${operator} ${threshold}%`,
      updatedAt: alarm.StateUpdatedTimestamp?.toISOString() ||
        new Date().toISOString(),
    };
  });
}

module.exports = { getAlerts, getInstances, getMetrics, getScalingEvents };
