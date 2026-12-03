# Backend (`backend/`)

Node.js + Express REST API for infrastructure health, metrics, scaling events, and alerts.

## Run locally

```bash
npm install
npm start
```

The API listens on `http://localhost:5000`. Copy `.env.example` to `.env` to
override local settings. Mock data is enabled by default; keep `USE_MOCK=true`
for offline development.

## Live AWS data

Set `USE_MOCK=false` and configure the required AWS credentials through the
standard AWS SDK credential provider chain. Set `AUTO_SCALING_GROUP_NAME` for
instance and scaling activity data. `EC2_INSTANCE_IDS` and `ALB_DIMENSION`
configure metrics; `TARGET_GROUP_ARN` enables target health checks. If an AWS
request fails, the API logs the error and returns the endpoint's mock data.

## Endpoints

- `GET /api/health`
- `GET /api/instances`
- `GET /api/metrics`
- `GET /api/scaling-events`
- `GET /api/alerts`

Run the API tests with `npm test`.
