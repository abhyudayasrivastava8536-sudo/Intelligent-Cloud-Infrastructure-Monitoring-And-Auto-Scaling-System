require("dotenv").config();

const cors = require("cors");
const express = require("express");
const awsData = require("./aws-data");
const { connectDB } = require("./db");
const mockData = require("./mock-data");

const app = express();
const port = Number(process.env.PORT) || 5000;
const useMock = (process.env.USE_MOCK || "true").toLowerCase() !== "false";

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  }),
);
app.use(express.json());

function handleAwsFailure(endpoint, error, fallback) {
  if (error.statusCode) {
    throw error;
  }
  console.error(`AWS request failed for ${endpoint}; returning mock data.`, error);
  return fallback();
}

function asyncRoute(handler) {
  return (request, response, next) => {
    Promise.resolve(handler(request, response)).catch(next);
  };
}

function endpoint(path, liveHandler, mockHandler) {
  app.get(
    `/api/${path}`,
    asyncRoute(async (_request, response) => {
      if (useMock) {
        response.json(await mockHandler());
        return;
      }

      try {
        response.json(await liveHandler());
      } catch (error) {
        response.json(await handleAwsFailure(path, error, mockHandler));
      }
    }),
  );
}

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok", mode: useMock ? "mock" : "live" });
});

endpoint("instances", awsData.getInstances, mockData.getInstances);
endpoint("metrics", awsData.getMetrics, mockData.getMetrics);
endpoint("scaling-events", awsData.getScalingEvents, mockData.getScalingEvents);
endpoint("alerts", awsData.getAlerts, mockData.getAlerts);

app.get("/api/rules", (_request, response) => {
  response.json(mockData.getRules());
});

app.post("/api/rules", (request, response) => {
  response.json(mockData.updateRules(request.body || {}));
});

app.post("/api/simulate", (request, response) => {
  response.json(mockData.setHighTraffic(request.body?.highTraffic));
});

app.use((error, _request, response, _next) => {
  console.error("API request failed.", error);
  response.status(error.statusCode || 500).json({
    error: error.statusCode ? error.message : "Internal server error",
  });
});

if (require.main === module) {
  connectDB().then(() => {
    app.listen(port, () => {
      console.log(`Monitoring API listening on http://localhost:${port}`);
    });
  });
}

module.exports = app;