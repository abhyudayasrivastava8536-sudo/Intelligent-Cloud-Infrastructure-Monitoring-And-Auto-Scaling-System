#!/usr/bin/env bash
set -euo pipefail

# Baseline health check, 6-request server distribution check, and 60s autocannon load test.
# Usage:
#   ./testing/run-baseline-test.sh http://localhost:3000
#   ./testing/run-baseline-test.sh http://<ALB_DNS_NAME>

TARGET_URL="${1:-${TARGET_URL:-}}"
CONNECTIONS="${CONNECTIONS:-20}"
DURATION_SECONDS="${DURATION_SECONDS:-60}"
SAMPLE_REQUESTS="${SAMPLE_REQUESTS:-6}"

if [[ -z "$TARGET_URL" ]]; then
  echo "Error: Target URL is required." >&2
  echo "Usage:" >&2
  echo "  ./testing/run-baseline-test.sh http://localhost:3000" >&2
  echo "  ./testing/run-baseline-test.sh http://<ALB_DNS_NAME>" >&2
  exit 1
fi

BASE_URL="${TARGET_URL%/}"
if [[ ! "$BASE_URL" =~ ^https?:// ]]; then
  echo "Error: Target URL must start with http:// or https://" >&2
  exit 1
fi

for cmd in curl node npx; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Error: '$cmd' is required but not installed." >&2
    exit 1
  fi
done

echo "============================================================"
echo " Baseline Load Test"
echo " Target URL : $BASE_URL"
echo " Connections: $CONNECTIONS | Duration: ${DURATION_SECONDS}s"
echo "============================================================"

# 1. Check /health endpoint
echo ""
echo "[1/3] Checking ${BASE_URL}/health ..."
HEALTH_BODY=$(curl -sS --max-time 10 -w "\n%{http_code}" "${BASE_URL}/health")
HEALTH_STATUS=$(echo "$HEALTH_BODY" | tail -n 1)
HEALTH_JSON=$(echo "$HEALTH_BODY" | sed '$d')

echo "  HTTP Status : $HEALTH_STATUS"
if ! node -e '
  const data = JSON.parse(process.argv[1]);
  console.log("  App Status  :", data.status);
  console.log("  Server      :", data.server);
  if (data.uptime !== undefined) console.log("  Uptime (s)  :", data.uptime);
  if (data.status !== "healthy") process.exit(1);
' "$HEALTH_JSON"; then
  echo "Error: /health check did not return a healthy JSON payload." >&2
  exit 1
fi

if [[ "$HEALTH_STATUS" != "200" ]]; then
  echo "Error: /health returned HTTP $HEALTH_STATUS (expected 200)." >&2
  exit 1
fi

# 2. Send 6 requests to / and show server names
echo ""
echo "[2/3] Sending $SAMPLE_REQUESTS requests to ${BASE_URL}/ to verify server distribution ..."
OBSERVED_SERVERS=()

for i in $(seq 1 "$SAMPLE_REQUESTS"); do
  BODY=$(curl -sS --max-time 10 -w "\n%{http_code}" "${BASE_URL}/")
  CODE=$(echo "$BODY" | tail -n 1)
  HTML=$(echo "$BODY" | sed '$d')

  if [[ "$CODE" != "200" ]]; then
    echo "  Request ${i}/${SAMPLE_REQUESTS}: FAILED (HTTP $CODE)" >&2
    exit 1
  fi

  SERVER_NAME=$(node -e '
    const html = process.argv[1];
    const h1 = html.match(/<h1>\s*Response from\s+([^<]+?)\s*<\/h1>/i);
    const title = html.match(/<title>\s*([^<]+?)\s*-\s*Cloud Target App\s*<\/title>/i);
    console.log((h1 && h1[1].trim()) || (title && title[1].trim()) || "Unknown");
  ' "$HTML")

  OBSERVED_SERVERS+=("$SERVER_NAME")
  echo "  Request ${i}/${SAMPLE_REQUESTS}: HTTP ${CODE} -> Server: ${SERVER_NAME}"
done

UNIQUE_SERVERS=$(printf "%s\n" "${OBSERVED_SERVERS[@]}" | sort -u | paste -sd ", " -)
UNIQUE_COUNT=$(printf "%s\n" "${OBSERVED_SERVERS[@]}" | sort -u | wc -l | tr -d ' ')
echo "  Unique servers seen (${UNIQUE_COUNT}): ${UNIQUE_SERVERS}"

# 3. Run autocannon for 60 seconds with 20 connections
echo ""
echo "[3/3] Running autocannon (-c ${CONNECTIONS} -d ${DURATION_SECONDS}) on ${BASE_URL}/ ..."
echo "  Please wait ${DURATION_SECONDS}s for the load test to finish..."

RAW_JSON=$(npx --yes autocannon -c "$CONNECTIONS" -d "$DURATION_SECONDS" --json "${BASE_URL}/")

node -e '
  const raw = process.argv[1];
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().startsWith("{"));
  const data = JSON.parse(lines[lines.length - 1] || raw);
  console.log("\n--- Autocannon Summary ---");
  console.log(`  Target          : ${data.url}`);
  console.log(`  Duration (s)    : ${data.duration}`);
  console.log(`  Connections     : ${data.connections}`);
  console.log(`  Requests/sec    : avg ${data.requests.average} | min ${data.requests.min} | max ${data.requests.max} | total ${data.requests.total}`);
  console.log(`  Latency (ms)    : avg ${data.latency.average} | p50 ${data.latency.p50} | p97.5 ${data.latency.p97_5} | p99 ${data.latency.p99} | max ${data.latency.max}`);
  console.log(`  Errors          : errors=${data.errors} | timeouts=${data.timeouts} | non2xx=${data.non2xx}`);
  console.log("--------------------------");
' "$RAW_JSON"
