from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.api import auth, comments, health, issues, me, projects
from app.api.deps import AuthError, auth_error_response
from app.db.base import Base
from app.db.session import engine
import app.models  # noqa: F401

app = FastAPI(title="IssueHub Backend", version="0.1.0")

allowed_origins = [
    "http://localhost",
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(me.router)
app.include_router(projects.router)
app.include_router(issues.router)
app.include_router(comments.router)


@app.on_event("startup")
def ensure_schema():
    settings = get_settings()
    if settings.app_env == "local":
        Base.metadata.create_all(bind=engine)


@app.exception_handler(AuthError)
def handle_auth_error(_, exc: AuthError):
    return auth_error_response(exc)