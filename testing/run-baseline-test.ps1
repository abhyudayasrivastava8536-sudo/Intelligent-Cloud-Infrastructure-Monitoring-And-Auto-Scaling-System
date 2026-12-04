<#
.SYNOPSIS
    Runs a baseline health check, load-balancer distribution check, and 60s autocannon load test.

.DESCRIPTION
    1. Checks GET <TargetUrl>/health
    2. Sends 6 GET requests to <TargetUrl>/ and prints the responding server names
    3. Runs autocannon for 60 seconds with 20 concurrent connections and reports
       requests/sec, latency, and errors.

.EXAMPLE
    .\testing\run-baseline-test.ps1 -TargetUrl http://localhost:3000
    .\testing\run-baseline-test.ps1 -TargetUrl http://<ALB_DNS_NAME>
#>

[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [string]$TargetUrl = $env:TARGET_URL,

    [int]$Connections = 20,

    [int]$DurationSeconds = 60,

    [int]$SampleRequests = 6
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($TargetUrl)) {
    Write-Host "Error: TargetUrl is required." -ForegroundColor Red
    Write-Host "Usage:"
    Write-Host "  .\testing\run-baseline-test.ps1 -TargetUrl http://localhost:3000"
    Write-Host "  .\testing\run-baseline-test.ps1 -TargetUrl http://<ALB_DNS_NAME>"
    exit 1
}

$BaseUrl = $TargetUrl.Trim().TrimEnd("/")
if ($BaseUrl -notmatch '^https?://') {
    Write-Host "Error: TargetUrl must start with http:// or https://" -ForegroundColor Red
    exit 1
}

if (-not (Get-Command npx -ErrorAction SilentlyContinue)) {
    Write-Host "Error: 'npx' is required (install Node.js LTS) to run autocannon." -ForegroundColor Red
    exit 1
}

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " Baseline Load Test"
Write-Host " Target URL : $BaseUrl"
Write-Host " Connections: $Connections | Duration: ${DurationSeconds}s"
Write-Host "============================================================" -ForegroundColor Cyan

# 1. Check /health endpoint
Write-Host "`n[1/3] Checking $BaseUrl/health ..." -ForegroundColor Yellow
try {
    $healthResponse = Invoke-WebRequest -Uri "$BaseUrl/health" -Method Get -TimeoutSec 10 -UseBasicParsing
    $healthStatusCode = [int]$healthResponse.StatusCode
    $healthBody = $healthResponse.Content | ConvertFrom-Json
    Write-Host "  HTTP Status : $healthStatusCode"
    Write-Host "  App Status  : $($healthBody.status)"
    Write-Host "  Server      : $($healthBody.server)"
    if ($null -ne $healthBody.uptime) {
        Write-Host "  Uptime (s)  : $($healthBody.uptime)"
    }
    if ($healthStatusCode -ne 200 -or $healthBody.status -ne "healthy") {
        Write-Host "Error: /health check did not report healthy." -ForegroundColor Red
        exit 1
    }
}
catch {
    Write-Host "Error: Failed to reach $BaseUrl/health - $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# 2. Send 6 requests to / and show server names
Write-Host "`n[2/3] Sending $SampleRequests requests to $BaseUrl/ to verify server distribution ..." -ForegroundColor Yellow
$observedServers = @()

for ($i = 1; $i -le $SampleRequests; $i++) {
    try {
        $resp = Invoke-WebRequest -Uri "$BaseUrl/" -Method Get -TimeoutSec 10 -UseBasicParsing
        $html = $resp.Content
        $serverName = "Unknown"

        if ($html -match '<h1>\s*Response from\s+([^<]+?)\s*</h1>') {
            $serverName = $Matches[1].Trim()
        }
        elseif ($html -match '<title>\s*([^<]+?)\s*-\s*Cloud Target App\s*</title>') {
            $serverName = $Matches[1].Trim()
        }
        elseif ($resp.Headers["X-Server-Name"]) {
            $serverName = $resp.Headers["X-Server-Name"]
        }

        $observedServers += $serverName
        Write-Host ("  Request {0}/{1}: HTTP {2} -> Server: {3}" -f $i, $SampleRequests, [int]$resp.StatusCode, $serverName)
    }
    catch {
        Write-Host ("  Request {0}/{1}: FAILED - {2}" -f $i, $SampleRequests, $_.Exception.Message) -ForegroundColor Red
        exit 1
    }
}

$uniqueServers = $observedServers | Select-Object -Unique
Write-Host ("  Unique servers seen ({0}): {1}" -f $uniqueServers.Count, ($uniqueServers -join ", "))

# 3. Run autocannon for 60 seconds with 20 connections
Write-Host "`n[3/3] Running autocannon (-c $Connections -d $DurationSeconds) on $BaseUrl/ ..." -ForegroundColor Yellow
Write-Host "  Please wait ${DurationSeconds}s for the load test to finish..."

$rawLines = & npx --yes autocannon -c $Connections -d $DurationSeconds --json "$BaseUrl/"
$exitCode = $LASTEXITCODE
if ($exitCode -ne 0) {
    Write-Host "Error: autocannon exited with code $exitCode." -ForegroundColor Red
    $rawLines | ForEach-Object { Write-Host $_ }
    exit $exitCode
}

$jsonText = ($rawLines | Where-Object { $_ -match '^\s*\{' } | Select-Object -Last 1)
if ([string]::IsNullOrWhiteSpace($jsonText)) {
    $jsonText = ($rawLines -join "`n")
}

try {
    $result = $jsonText | ConvertFrom-Json
    Write-Host "`n--- Autocannon Summary ---" -ForegroundColor Green
    Write-Host ("  Target          : {0}" -f $result.url)
    Write-Host ("  Duration (s)    : {0}" -f $result.duration)
    Write-Host ("  Connections     : {0}" -f $result.connections)
    Write-Host ("  Requests/sec    : avg {0} | min {1} | max {2} | total {3}" -f `
        $result.requests.average, $result.requests.min, $result.requests.max, $result.requests.total)
    Write-Host ("  Latency (ms)    : avg {0} | p50 {1} | p97.5 {2} | p99 {3} | max {4}" -f `
        $result.latency.average, $result.latency.p50, $result.latency.p97_5, $result.latency.p99, $result.latency.max)
    Write-Host ("  Errors          : errors={0} | timeouts={1} | non2xx={2}" -f `
        $result.errors, $result.timeouts, $result.non2xx)
    Write-Host "--------------------------" -ForegroundColor Green
}
catch {
    Write-Host "Warning: Could not parse autocannon JSON output; raw output follows:" -ForegroundColor Yellow
    $rawLines | ForEach-Object { Write-Host $_ }
}
