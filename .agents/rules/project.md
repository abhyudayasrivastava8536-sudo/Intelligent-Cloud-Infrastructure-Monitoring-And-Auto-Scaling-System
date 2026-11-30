---
trigger: always_on
---
# Workspace Integration Rules

- Strictly follow the directory boundaries and REST API JSON schemas in root `AGENTS.md`.
- Keep `frontend/` and `backend/` contract fields identical (`GET /api/health`, `GET /api/instances`, `GET /api/metrics`, `GET /api/scaling-events`, `GET /api/alerts`).
- Never commit secrets or `.env` files; always support `USE_MOCK=true` fallback in `backend/`.
