from fastapi import Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.user import User
from app.models.enums import ProjectRole


class AuthError(Exception):
    def __init__(self, code: str, message: str, details: dict | None = None, status_code: int = 401):
        self.code = code
        self.message = message
        self.details = details
        self.status_code = status_code


def auth_error_response(exc: AuthError):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": exc.code, "message": exc.message, "details": exc.details}},
    )


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise AuthError(code="auth_missing", message="Missing or invalid Authorization header")

    token = auth_header.replace("Bearer ", "", 1).strip()
    try:
        user_id = decode_access_token(token)
    except Exception:
        raise AuthError(code="auth_invalid", message="Invalid or expired token")

    user = db.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    if not user:
        raise AuthError(code="auth_invalid", message="User not found")
    return user


def get_project(project_id: int, db: Session) -> Project:
    project = db.execute(select(Project).where(Project.id == project_id)).scalar_one_or_none()
    if not project:
        raise AuthError(code="project_not_found", message="Project not found", status_code=404)
    return project


def get_project_membership(project_id: int, user_id: int, db: Session) -> ProjectMember:
    membership = db.execute(
        select(ProjectMember).where(
            ProjectMember.project_id == project_id, ProjectMember.user_id == user_id
        )
    ).scalar_one_or_none()
    if not membership:
        raise AuthError(code="project_access_denied", message="Not a member of this project", status_code=403)
    return membership


def require_project_member(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectMember:
    get_project(project_id, db)
    return get_project_membership(project_id, current_user.id, db)


def require_project_maintainer(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectMember:
    membership = require_project_member(project_id, current_user, db)
    if membership.role != ProjectRole.MAINTAINER:
        raise AuthError(code="project_forbidden", message="Maintainer role required", status_code=403)
    return membership
