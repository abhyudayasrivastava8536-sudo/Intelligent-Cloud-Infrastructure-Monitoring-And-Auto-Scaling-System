const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const app = require("../src/server");

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});

test("health reports the configured mock mode", async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok", mode: "mock" });
});

test("mock endpoints return the documented response shapes", async () => {
  const [instancesResponse, metricsResponse, scalingResponse, alertsResponse] =
    await Promise.all([
      fetch(`${baseUrl}/api/instances`),
      fetch(`${baseUrl}/api/metrics`),
      fetch(`${baseUrl}/api/scaling-events`),
      fetch(`${baseUrl}/api/alerts`),
    ]);

  const instances = await instancesResponse.json();
  const metrics = await metricsResponse.json();
  const scalingEvents = await scalingResponse.json();
  const alerts = await alertsResponse.json();

  assert.deepEqual(
    [instances.total, instances.healthy, instances.unhealthy],
    [2, 2, 0],
  );
  assert.equal(typeof instances.instances[0].az, "string");
  assert.equal(typeof metrics.currentCpu, "number");
  assert.equal(typeof metrics.avgResponseTimeMs, "number");
  assert.equal(typeof metrics.cpu[0].time, "string");
  assert.equal(typeof metrics.requests[0].value, "number");
  assert.equal(typeof scalingEvents[0].instancesBefore, "number");
  assert.equal(typeof alerts[0].updatedAt, "string");
});
