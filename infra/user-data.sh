#!/bin/bash
set -euo pipefail

# EC2 bootstrap script (Amazon Linux 2023 & Ubuntu compatible)
if command -v dnf >/dev/null 2>&1; then
  dnf install -y nodejs
elif command -v apt-get >/dev/null 2>&1; then
  apt-get update -y
  apt-get install -y curl ca-certificates
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi

mkdir -p /opt/ec2-target-app

cat <<'EOF' > /opt/ec2-target-app/server.js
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
    return sendJson(res, 200, { ok: true, server: SERVER_NAME, hostname: os.hostname() });
  }

  const localTime = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(`<h1>Response from ${SERVER_NAME}</h1><p>Hostname: ${os.hostname()}</p><p>Local Time (IST): ${localTime}</p><p><a href="/health">/health</a> | <a href="/work">/work</a></p>`);
});

server.listen(PORT, () => {
  console.log(`EC2 target server listening on port ${PORT} (${SERVER_NAME})`);
});
EOF

cat <<'EOF' > /etc/systemd/system/ec2-target-app.service
[Unit]
Description=EC2 Target App Behind AWS ALB
After=network.target

[Service]
Type=simple
Environment=PORT=3000
ExecStart=/usr/bin/node /opt/ec2-target-app/server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now ec2-target-app
