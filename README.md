# LLM Router

A self-hosted router for LLM API calls: register multiple LLM connections, set a priority order, and let the router automatically fail over to the next one if a call fails. Includes an admin dashboard to manage connections, generate API keys, inspect logs, and test chat.

## Stack
- **Backend:** Node.js + Express + SQLite (via Node's built-in `node:sqlite`, no native build step)
- **Frontend:** React + Vite

## Project layout
```
backend/   Express API + SQLite database
frontend/  React admin dashboard (Vite)
```

## Getting started

### Option A: Docker (recommended for deployment)

Requires Docker and Docker Compose.

```bash
cp .env.example .env      # set a real JWT_SECRET
docker compose up -d --build
```

- Dashboard: http://localhost:8080
- Router API: http://localhost:4000/api/v1/chat
- The SQLite database persists in the `router-data` named volume, so `docker compose down` / `up` won't lose data (use `docker compose down -v` to wipe it).
- Watch the backend logs for the seeded admin login and default API key on first boot:
  ```bash
  docker compose logs backend | grep seed
  ```
- To rebuild after code changes: `docker compose up -d --build`
- To stop: `docker compose down`

Two containers are built:
- `backend` — Node/Express/SQLite API, built from `backend/Dockerfile`, data volume-mounted at `/app/data`
- `frontend` — static React build served by nginx (`frontend/Dockerfile`), which also proxies `/api/*` to the backend container so the browser only ever talks to one origin

### Option B: Run locally without Docker

#### 1. Backend

```bash
cd backend
npm install
npm start          # http://localhost:4000
```
On first run it creates `backend/data/router.db` and prints:
- A default admin login: **admin / admin123**
- A default router API key (starts with `sk-router-...`)

Save that API key — it's shown again (revealable) in the dashboard's API Keys page.

Optional `.env` in `backend/`:
```
PORT=4000
JWT_SECRET=replace-with-a-long-random-string
```

#### 2. Frontend
```bash
cd frontend
npm install
npm run dev         # http://localhost:5173
```
The dev server proxies `/api/*` to `http://localhost:4000`. Log in with the admin credentials above.

For production, `npm run build` outputs static files to `frontend/dist/` — serve them with any static host or behind the same reverse proxy as the backend.

## How routing works
1. Add one or more LLM connections in **Connections**, each with an endpoint, model, and priority (lower number = tried first). Endpoints must speak the OpenAI-compatible `/chat/completions` shape (OpenAI, Azure OpenAI compat mode, OpenRouter, Groq, local Ollama/LM Studio, etc.).
2. Generate a router API key in **API Keys**.
3. Call the router:
   ```bash
   curl -X POST http://localhost:4000/api/v1/chat \
     -H "Authorization: Bearer sk-router-..." \
     -H "Content-Type: application/json" \
     -d '{"message": "Hello!"}'
   ```
   The router tries connections in priority order. If the first one fails (timeout, error, offline), it automatically tries the next, and so on. The response includes which connection answered:
   ```json
   { "reply": "...", "used_connection": { "id": 2, "name": "OpenAI GPT-4o" }, "attempts": [...] }
   ```
4. Every request/response is logged and searchable in **Logs**.
5. Use **Connections → Test** (or "Check all") to ping a connection and mark it online/offline. Live traffic through the router also updates status automatically.
6. **Playground** lets you chat directly from the dashboard, either against a specific connection or through the same auto priority/fallback logic as the public API.

## Auth model
- **Admin dashboard** (`/api/admin/*`): protected by a JWT issued at `/api/admin/login`, valid 12h.
- **Router API** (`/api/v1/*`): protected by a generated API key (`Authorization: Bearer sk-router-...` or `x-api-key` header), managed from the dashboard.

## Notes
- SQLite storage lives at `backend/data/router.db` locally, or inside the `router-data` Docker volume at `/app/data/router.db` when run via Compose. Back it up like any file (`docker run --rm -v llm-router_router-data:/data -v $PWD:/backup alpine tar czf /backup/router-data-backup.tgz /data` works for the Docker volume).
- Health checks and live chat calls have a 15s timeout per connection.
- Change the default admin password from the dashboard (or via `POST /api/admin/change-password`) before exposing this beyond localhost, and set a strong `JWT_SECRET`.
