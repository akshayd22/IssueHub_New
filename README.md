# IssueHub — Lightweight Bug Tracker

IssueHub is a minimal, GenAI-aware bug tracker designed to preserve intent and traceability while staying aligned with a traditional project/issue workflow. Teams can create projects, file issues, comment, and track status with role-based access.

## Tech Stack
- Backend: FastAPI, SQLAlchemy 2.x, Alembic
- Database: PostgreSQL (SQLite for local/dev)
- Auth: Email/password with JWT (Bearer token)
- Frontend: React (Vite) + Tailwind CSS
- Testing: Pytest + FastAPI TestClient

## Architecture Notes
- IssueHub is a system of record; integrations are reference-based, not SDK-driven.
- REST JSON API with structured errors: `{ "error": { "code", "message", "details?" } }`.
- Project roles: `member`, `maintainer`.
- Migrations managed with Alembic; PostgreSQL is the primary target, SQLite is supported for local dev/tests.

## Repository Structure
```
backend/   FastAPI app, DB models, migrations, tests
frontend/  React + Tailwind UI
ai/        Control-plane docs for GenAI workflow
docker/    Docker compose + env templates
```

## Environment Variables
Backend expects:
- `APP_ENV` (local/dev/prod)
- `DATABASE_URL`
- `SECRET_KEY`
- `ACCESS_TOKEN_EXPIRE_MINUTES`

Example local `.env` (do not commit real secrets):
```
APP_ENV=local
DATABASE_URL=sqlite:///./issuehub.db
SECRET_KEY=change-me
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

Docker uses:
- `docker/postgres.env` for Postgres credentials
- `.env` for backend env vars

## Backend Setup (Local)
Use Python 3.11 or 3.12 (SQLAlchemy 2.x is not compatible with Python 3.13 yet).
```
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
```

### Migrations
Alembic config is in `backend/alembic.ini`.
```
cd backend
alembic upgrade head
```

### Run Backend
```
cd backend
uvicorn app.main:app --reload
```

## Backend Setup (Docker)
```
docker compose -f docker/docker-compose.yml up --build
```

Docker env files:
- `.env` for backend configuration
- `docker/postgres.env` for Postgres credentials

## Frontend Setup
```
cd frontend
npm install
npm run dev
```

The frontend expects the API at `http://localhost:8000`. Override with:
```
VITE_API_BASE_URL=http://localhost:8000
```

## Tests (Backend)
```
cd backend
pytest
```

## Auth Notes
- Logout is stateless for JWT; `POST /api/auth/logout` returns `{ "status": "ok" }` and clients should drop the token locally.

## Core API Endpoints
Auth:
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/me`

Projects:
- `POST /api/projects`
- `GET /api/projects`
- `GET /api/projects/{id}`
- `POST /api/projects/{id}/members`
- `GET /api/projects/{id}/members`

Issues:
- `GET /api/projects/{id}/issues`
- `POST /api/projects/{id}/issues`
- `GET /api/issues/{issue_id}`
- `PATCH /api/issues/{issue_id}`
- `DELETE /api/issues/{issue_id}`

Comments:
- `GET /api/issues/{issue_id}/comments`
- `POST /api/issues/{issue_id}/comments`

## API Deviations
- No deviations from the provided assignment contract.

## Known Limitations / What I'd Do Next
- No audit log or activity timeline yet.
- No seed script included (optional for demo data).
- Pagination is basic (offset/limit).
- UI is intentionally minimal; could be enhanced with richer analytics.
- Add async background email notifications for mentions and status changes.
- Add advanced search (full-text) and saved filters.

## Trade-offs
- Kept APIs simple and explicit for clarity and interview readiness.
- Chose JWT for stateless auth and ease of local testing.
- Used Tailwind to deliver a tidy, responsive UI without heavy UI libraries.

## Optional Seed Data (Not Included)
If needed for demos, add a simple seed script to create:
- 1–2 projects
- 10–20 issues
- A few comments per issue
