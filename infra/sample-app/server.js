const http = require("http");
const os = require("os");

const PORT = process.env.PORT || 3000;
const SERVER_NAME = process.env.SERVER_NAME || os.hostname();

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ status: "healthy", server: SERVER_NAME }));
  }

  // Controlled CPU work route for load-testing and auto-scaling verification
  if (req.url === "/work") {
    const end = Date.now() + 80;
    while (Date.now() < end) {
      Math.sqrt(Math.random() * 999999);
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true, server: SERVER_NAME }));
  }

  res.writeHead(200, { "Content-Type": "text/html" });
  res.end(`<h1>Response from ${SERVER_NAME}</h1><p>Status: Running behind AWS ALB</p>`);
});

server.listen(PORT, () => {
  console.log(`EC2 target server listening on port ${PORT} (${SERVER_NAME})`);
});
