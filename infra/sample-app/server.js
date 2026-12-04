const http = require("http");
const os = require("os");

const PORT = Number(process.env.PORT) || 3000;
const SERVER_NAME = process.env.SERVER_NAME || os.hostname();
let healthy = true;

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(JSON.stringify(payload));
}

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    return sendJson(res, healthy ? 200 : 503, {
      status: healthy ? "healthy" : "unhealthy",
      server: SERVER_NAME,
      uptime: Number(process.uptime().toFixed(2)),
    });
  }

  if (req.url === "/toggle-health") {
    healthy = !healthy;
    return sendJson(res, 200, {
      server: SERVER_NAME,
      healthy,
      status: healthy ? "healthy" : "unhealthy",
    });
  }

  if (req.url === "/work") {
    const end = Date.now() + 80;
    while (Date.now() < end) {
      Math.sqrt(Math.random() * 999999);
    }
    return sendJson(res, 200, {
      ok: true,
      server: SERVER_NAME,
      hostname: os.hostname(),
    });
  }

  const localTime = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${SERVER_NAME} - Cloud Target App</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; display: grid; place-items: center; min-height: 100vh; margin: 0; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 28px 36px; max-width: 480px; }
    h1 { margin-top: 0; color: #38bdf8; }
    code { background: #0f172a; padding: 2px 6px; border-radius: 4px; }
    a { color: #7dd3fc; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Response from ${SERVER_NAME}</h1>
    <p><strong>Hostname:</strong> <code>${os.hostname()}</code></p>
    <p><strong>Local Time (IST):</strong> ${localTime}</p>
    <p><strong>Health Status:</strong> ${healthy ? "Healthy (200)" : "Unhealthy (503)"}</p>
    <p>
      <a href="/health">/health</a> |
      <a href="/work">/work</a> |
      <a href="/toggle-health">/toggle-health</a>
    </p>
  </div>
</body>
</html>`);
});

server.listen(PORT, () => {
  console.log(`EC2 target server listening on port ${PORT} (${SERVER_NAME})`);
});
