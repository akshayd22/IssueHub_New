from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import joinedload
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_project_maintainer, require_project_member
from app.core.config import get_settings
from app.db.base import Base
from app.db.session import engine
from app.db.session import get_db
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.user import User
from app.models.enums import ProjectRole
from app.schemas.project import (
    ProjectCreate,
    ProjectMemberCreate,
    ProjectMemberDetail,
    ProjectMemberResponse,
    ProjectResponse,
)


router = APIRouter(prefix="/api/projects", tags=["projects"])


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    if settings.app_env == "local":
        Base.metadata.create_all(bind=engine)
    project_key = payload.key.strip().upper()
    existing = db.execute(select(Project).where(Project.key == project_key)).scalar_one_or_none()
    if existing:
        return JSONResponse(
            status_code=status.HTTP_409_CONFLICT,
            content={"error": {"code": "project_key_taken", "message": "Project key already exists"}},
        )

    project = Project(name=payload.name.strip(), key=project_key, description=payload.description)
    db.add(project)
    try:
        db.flush()
        membership = ProjectMember(project_id=project.id, user_id=current_user.id, role=ProjectRole.MAINTAINER)
        db.add(membership)
        db.commit()
        db.refresh(project)
        return project
    except SQLAlchemyError as err:
        db.rollback()
        details = {"reason": str(err)} if settings.app_env == "local" else None
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "error": {
                    "code": "project_create_failed",
                    "message": "Unable to create project. Check database connectivity and migrations.",
                    "details": details,
                }
            },
        )


@router.get("", response_model=list[ProjectResponse])
def list_projects(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    stmt = (
        select(Project)
        .join(ProjectMember, ProjectMember.project_id == Project.id)
        .where(ProjectMember.user_id == current_user.id)
        .order_by(Project.created_at.desc())
    )
    return list(db.execute(stmt).scalars().all())


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: int,
    membership: ProjectMember = Depends(require_project_member),
):
    return membership.project


@router.post("/{project_id}/members", response_model=ProjectMemberResponse, status_code=status.HTTP_201_CREATED)
def add_member(
    project_id: int,
    payload: ProjectMemberCreate,
    _: ProjectMember = Depends(require_project_maintainer),
    db: Session = Depends(get_db),
):
    normalized_email = payload.email.lower()
    user = db.execute(select(User).where(User.email == normalized_email)).scalar_one_or_none()
    if not user:
        return JSONResponse(
            status_code=status.HTTP_404_NOT_FOUND,
            content={"error": {"code": "user_not_found", "message": "User not found"}},
        )

    existing = db.execute(
        select(ProjectMember).where(
            ProjectMember.project_id == project_id, ProjectMember.user_id == user.id
        )
    ).scalar_one_or_none()
    if existing:
        return JSONResponse(
            status_code=status.HTTP_409_CONFLICT,
            content={"error": {"code": "member_exists", "message": "User is already a project member"}},
        )

    membership = ProjectMember(project_id=project_id, user_id=user.id, role=payload.role)
    db.add(membership)
    db.commit()
    db.refresh(membership)
    return membership


@router.get("/{project_id}/members", response_model=list[ProjectMemberDetail])
def list_members(
    project_id: int,
    _: ProjectMember = Depends(require_project_member),
    db: Session = Depends(get_db),
):
    members = (
        db.execute(
            select(ProjectMember)
            .options(joinedload(ProjectMember.user))
            .where(ProjectMember.project_id == project_id)
        )
        .scalars()
        .all()
    )
    return members


@router.get("/{project_id}/members/me", response_model=ProjectMemberResponse)
def get_my_membership(
    project_id: int,
    membership: ProjectMember = Depends(require_project_member),
):
    return membership
