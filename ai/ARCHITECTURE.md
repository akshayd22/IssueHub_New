Architecture Baseline (AI Reference)
------------------------------------
- Backend: FastAPI with SQLAlchemy 2.x; migrations via Alembic.
- Frontend: React (Vite) using Fetch API; defer additional state libs until justified.
- Auth: Email/password with JWT bearer tokens; passwords hashed with bcrypt or argon2.
- Database: PostgreSQL primary; SQLite only for local development.
- Integration philosophy: IssueHub remains the system of record; external systems reference it rather than embedding SDKs.
- Non-goals: no AI model hosting, no SDK distribution, no runtime hooks into external agents.
