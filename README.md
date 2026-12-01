# Developer API Platform — API Hub

A production-style Developer API Platform where users can create projects, generate and manage API keys, browse a catalog of ready-to-use demo APIs, monitor every request, configure webhooks, and view usage analytics — through a modern React dashboard with a full **admin mode** for platform administrators.

![Tech](https://img.shields.io/badge/Django-4.2-green) ![Tech](https://img.shields.io/badge/React-18-blue) ![Tech](https://img.shields.io/badge/TypeScript-5-blue) ![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088FF)

## Screenshots

| | |
|---|---|
| **Login** | **User Dashboard** |
| ![Login](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png) |
| **Admin Dashboard** — platform-wide stats | **Admin: User Management** — change roles & tiers inline |
| ![Admin Dashboard](docs/screenshots/admin-dashboard.png) | ![Admin Users](docs/screenshots/admin-users.png) |
| **Admin: All Projects** | **Admin: API Catalog** — enable/disable demo APIs |
| ![Admin Projects](docs/screenshots/admin-projects.png) | ![Admin APIs](docs/screenshots/admin-apis.png) |
| **Admin: Request Logs** (all projects) | **API Keys Management** |
| ![Admin Logs](docs/screenshots/admin-logs.png) | ![API Keys](docs/screenshots/api-keys.png) |
| **Webhooks** — signed deliveries with retry | **Usage Analytics** |
| ![Webhooks](docs/screenshots/webhooks.png) | ![Analytics](docs/screenshots/analytics.png) |
| **Mobile view** — fully responsive | |
| ![Mobile](docs/screenshots/mobile-dashboard.png) | |

## Features

### For users
- 🔐 **Authentication** — JWT access/refresh tokens stored in HttpOnly cookies, with automatic silent refresh on 401
- 📁 **Projects** — create and manage API projects with subscription tiers (free / pro / enterprise)
- 🔑 **API Key Management** — generate, revoke, and rotate keys with scopes (`read` / `write` / `admin`) and expiry dates
- 🧭 **API Catalog** — browse demo APIs (weather, tasks, currency) and enable them per project
- 🌐 **Working demo APIs** — call `GET /external/v1/weather`, `/external/v1/tasks`, `/external/v1/currencies`, and more with your API key
- ⚡ **Rate Limiting** — Redis-backed sliding-window rate limits per project tier and per API, with `X-RateLimit-*` headers and graceful fail-open when Redis is down
- 📊 **Request Logging** — every request logged with method, path, status, latency, IP and user agent
- 📈 **Analytics** — per-project and per-API usage charts (requests, success rate, latency) via Recharts
- 🪝 **Webhooks** — subscribe to `api_key.created`, `api_key.revoked`, `project.created` events; deliveries are signed with **HMAC-SHA256** (`X-Webhook-Signature`), retried with backoff, and fully logged. Test-fire and rotate secrets from the dashboard
- 📱 **Responsive UI** — the sidebar becomes a slide-in drawer on mobile; tables scroll horizontally; works from 375px up

### For admins
Admins (users with `role = admin`) get an **Administration** section in the sidebar:

- 🛡️ **Admin Dashboard** — platform-wide totals (users, projects, API keys, requests), live health metrics (error rate, avg latency) and subscription-tier distribution
- 👥 **User Management** — search users, change roles (`user` ⇄ `admin`), change subscription tiers, deactivate/reactivate accounts (admins cannot lock themselves out)
- 📁 **All Projects** — every project on the platform with owner, usage and error rate; change tiers, deactivate projects
- 📜 **All Request Logs** — traffic from all projects with filters (method, outcome, owner email) and pagination
- 🧰 **API Catalog Management** — activate/deactivate API definitions and tune default rate limits

Admin-only backend endpoints live under `/api/admin/` and are enforced server-side by an `IsAdminRole` permission (regular users get `403`).

## Tech Stack

### Backend
- Django 4.2 + Django REST Framework
- PostgreSQL (with optional SQLite mode for quick local runs: `DB_ENGINE=sqlite`)
- Redis (rate limiting) + Celery (metric aggregation)
- SimpleJWT with HttpOnly cookie auth
- drf-spectacular (OpenAPI 3 schema + Swagger UI)
- pytest + pytest-django + coverage

### Frontend
- React 18 + TypeScript + Vite
- TanStack Query (server state) + react-hook-form + zod
- Tailwind CSS + shadcn/ui components
- Recharts for analytics
- lucide-react icons

## Project Structure

```
api-platform/
├── backend/
│   ├── apps/
│   │   ├── accounts/       # User auth, roles, JWT cookies
│   │   ├── projects/       # Project CRUD, usage stats
│   │   ├── api_keys/       # API key generation, rotation, revocation
│   │   ├── gateway/        # API definitions, project-API assignments, demo endpoints
│   │   ├── api_logs/       # Request logging middleware + analytics services
│   │   ├── rate_limiting/  # Redis sliding-window rate limiter (tiered)
│   │   ├── webhooks/       # Webhook endpoints, HMAC-signed deliveries, retry log
│   │   ├── admin_api/      # Admin-only stats/users/projects/logs/API management
│   │   └── common/         # Choices, permissions, exception handler
│   ├── config/
│   │   └── settings/       # base / development / production
│   ├── requirements/
│   └── manage.py
├── frontend/               # React dashboard (Vite)
├── docs/screenshots/       # README screenshots
└── .github/workflows/      # CI for backend and frontend
```

## Quick Start

### Prerequisites
- Python 3.10+
- PostgreSQL and Redis **or** nothing at all (SQLite quick mode — Redis is optional, rate limiting fails open without it)
- Node.js 18+

### 1. Clone the repository

```bash
git clone https://github.com/Talha668/API-Platform.git
cd api-platform
```

### 2. Backend setup

```bash
cd backend
python -m venv venv
source venv/bin/activate          # On Windows: venv\Scripts\activate
pip install -r requirements/development.txt
cp .env.example .env              # edit with your credentials
```

**Option A — SQLite (fastest, zero services needed):**

```bash
# in .env:  DB_ENGINE=sqlite
python manage.py migrate
```

**Option B — PostgreSQL + Redis:**

```bash
# in .env:  DB_ENGINE=postgres (or remove the line), set DB_* and REDIS_URL
python manage.py migrate
```

### 3. Seed demo data & create accounts

```bash
python manage.py seed_all         # users + projects + API keys + logs + demo APIs
```

`seed_all` runs every seeder and is safe to re-run. Demo accounts (created by `seed_users`):

| Role  | Email                    | Password        |
|-------|--------------------------|-----------------|
| Admin | `admin@apihub.dev`       | `AdminPass123!` |
| User  | `jane.smith@example.com` | `SecurePass123!`|
| User  | `bob.wilson@example.com` | `SecurePass123!`|

### 4. Run the backend

```bash
python manage.py runserver
```

- API: http://localhost:8000
- Swagger UI: http://localhost:8000/api/docs/
- OpenAPI schema: http://localhost:8000/api/schema/
- Django admin: http://localhost:8000/admin/

### 5. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000 — the dev server proxies `/api` to the backend on port 8000.

## Testing

```bash
# Backend (35 tests: auth flow, admin API, webhooks incl. signed deliveries)
cd backend
python -m pytest                    # add --cov=apps for coverage

# Frontend
cd frontend
npm run lint                        # ESLint (zero warnings allowed)
npm run build                       # tsc + production build
```

## CI

GitHub Actions workflows run on every push/PR that touches the relevant code:

- **`.github/workflows/backend.yml`** — spins up PostgreSQL + Redis service containers, checks migrations are up to date, runs migrations, runs the full pytest suite with coverage, and smoke-checks that the server boots and serves the OpenAPI schema.
- **`.github/workflows/frontend.yml`** — installs pinned dependencies, runs ESLint (`--max-warnings 0`), runs `tsc && vite build`, and uploads the production bundle as an artifact.

## API Overview

| Area | Endpoints |
|------|-----------|
| Auth | `POST /api/auth/register/` `login/` `logout/` `refresh/` · `GET/PATCH /api/auth/me/` |
| Projects | `GET/POST /api/projects/` · `GET/PATCH/DELETE /api/projects/{id}/` · `usage/` · `rate-limit/` |
| API Keys | `GET/POST /api/api-keys/projects/{id}/keys/` · `{key_id}/` · `{key_id}/regenerate/` |
| APIs & Gateway | `GET /api/gateway/apis/` · `…/apis/enable/` · `…/apis/{slug}/disable/` |
| Logs & Analytics | `GET /api/api-logs/projects/{id}/logs/` · `…/analytics/` · `…/apis/{slug}/analytics/` |
| Webhooks | `GET/POST /api/webhooks/projects/{id}/webhooks/` · `{id}/` · `{id}/deliveries/` · `{id}/test/` · `{id}/rotate-secret/` · `GET /api/webhooks/webhooks/events/` |
| Admin (role=admin) | `GET /api/admin/stats/` · `users/` · `projects/` · `logs/` · `apis/` · `PATCH …/{id}/` |
| External demo APIs | `GET /external/v1/weather` `weather/forecast` `tasks` `tasks/{id}` `currencies` `exchange-rates` (auth: `X-API-Key` header) |

Authenticate dashboard requests with the JWT cookies; authenticate external API calls with an API key (`X-API-Key: <key>`).

## Development Phases

- ✅ Phase 1: Foundation (Authentication, Projects, API Keys)
- ✅ Phase 2: Gateway & Request Logging
- ✅ Phase 3: Rate Limiting & Analytics
- ✅ Phase 4: React Dashboard
- ✅ Phase 5: Webhooks (HMAC-signed, retried, with delivery log)
- ✅ Phase 6: Testing & CI (pytest suite + GitHub Actions for frontend and backend)
- ✅ Phase 7: Admin dashboard (users, projects, logs, API catalog management)

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request — CI will run the backend and frontend pipelines

## License

MIT License
