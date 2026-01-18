from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import JSONResponse
from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import AuthError, get_current_user, get_project_membership, require_project_member
from app.db.session import get_db
from app.models.enums import IssuePriority, IssueStatus, ProjectRole
from app.models.issue import Issue
from app.models.project_member import ProjectMember
from app.models.user import User
from app.schemas.issue import IssueCreate, IssueListResponse, IssueResponse, IssueUpdate


router = APIRouter(prefix="/api", tags=["issues"])


def _apply_issue_filters(
    stmt: Select,
    query: str | None,
    status_value: IssueStatus | None,
    priority_value: IssuePriority | None,
    assignee_id: int | None,
):
    if query:
        stmt = stmt.where(Issue.title.ilike(f"%{query}%"))
    if status_value:
        stmt = stmt.where(Issue.status == status_value)
    if priority_value:
        stmt = stmt.where(Issue.priority == priority_value)
    if assignee_id is not None:
        stmt = stmt.where(Issue.assignee_id == assignee_id)
    return stmt


def _apply_issue_sort(stmt: Select, sort: str | None):
    if sort == "priority":
        return stmt.order_by(Issue.priority.desc(), Issue.created_at.desc())
    if sort == "status":
        return stmt.order_by(Issue.status.asc(), Issue.created_at.desc())
    return stmt.order_by(Issue.created_at.desc())


@router.get("/projects/{project_id}/issues", response_model=IssueListResponse)
def list_project_issues(
    project_id: int,
    _: ProjectMember = Depends(require_project_member),
    db: Session = Depends(get_db),
    q: str | None = Query(default=None),
    status_filter: IssueStatus | None = Query(default=None, alias="status"),
    priority_filter: IssuePriority | None = Query(default=None, alias="priority"),
    assignee: int | None = Query(default=None),
    sort: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    base_stmt = select(Issue).where(Issue.project_id == project_id)
    filtered = _apply_issue_filters(base_stmt, q, status_filter, priority_filter, assignee)
    total = db.execute(select(func.count()).select_from(filtered.subquery())).scalar_one()

    sorted_stmt = _apply_issue_sort(filtered, sort)
    paged = db.execute(
        sorted_stmt.options(joinedload(Issue.reporter), joinedload(Issue.assignee)).limit(limit).offset(offset)
    ).scalars().all()
    return IssueListResponse(items=paged, total=total)


@router.post("/projects/{project_id}/issues", response_model=IssueResponse, status_code=status.HTTP_201_CREATED)
def create_issue(
    project_id: int,
    payload: IssueCreate,
    membership: ProjectMember = Depends(require_project_member),
    db: Session = Depends(get_db),
):
    if payload.assignee_id is not None:
        assignee_member = db.execute(
            select(ProjectMember).where(
                ProjectMember.project_id == project_id, ProjectMember.user_id == payload.assignee_id
            )
        ).scalar_one_or_none()
        if not assignee_member:
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST,
                content={"error": {"code": "assignee_invalid", "message": "Assignee is not in this project"}},
            )

    issue = Issue(
        project_id=project_id,
        title=payload.title.strip(),
        description=payload.description,
        priority=payload.priority,
        reporter_id=membership.user_id,
        assignee_id=payload.assignee_id,
    )
    db.add(issue)
    db.commit()
    db.refresh(issue)
    return issue


@router.get("/issues/{issue_id}", response_model=IssueResponse)
def get_issue(
    issue_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    issue = db.execute(
        select(Issue)
        .options(joinedload(Issue.reporter), joinedload(Issue.assignee))
        .where(Issue.id == issue_id)
    ).scalar_one_or_none()
    if not issue:
        return JSONResponse(
            status_code=status.HTTP_404_NOT_FOUND,
            content={"error": {"code": "issue_not_found", "message": "Issue not found"}},
        )

    get_project_membership(issue.project_id, current_user.id, db)
    return issue


@router.patch("/issues/{issue_id}", response_model=IssueResponse)
def update_issue(
    issue_id: int,
    payload: IssueUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    issue = db.execute(select(Issue).where(Issue.id == issue_id)).scalar_one_or_none()
    if not issue:
        return JSONResponse(
            status_code=status.HTTP_404_NOT_FOUND,
            content={"error": {"code": "issue_not_found", "message": "Issue not found"}},
        )

    membership = get_project_membership(issue.project_id, current_user.id, db)
    is_maintainer = membership.role == ProjectRole.MAINTAINER
    is_reporter = issue.reporter_id == current_user.id

    if not (is_maintainer or is_reporter):
        raise AuthError(code="issue_forbidden", message="Not allowed to update this issue", status_code=403)

    if payload.status is not None and not is_maintainer:
        raise AuthError(code="issue_forbidden", message="Only maintainers can change status", status_code=403)

    if payload.assignee_id is not None and not is_maintainer:
        raise AuthError(code="issue_forbidden", message="Only maintainers can change assignee", status_code=403)

    if payload.assignee_id is not None:
        assignee_member = db.execute(
            select(ProjectMember).where(
                ProjectMember.project_id == issue.project_id, ProjectMember.user_id == payload.assignee_id
            )
        ).scalar_one_or_none()
        if not assignee_member:
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST,
                content={"error": {"code": "assignee_invalid", "message": "Assignee is not in this project"}},
            )

    if payload.title is not None:
        issue.title = payload.title.strip()
    if payload.description is not None:
        issue.description = payload.description
    if payload.priority is not None:
        issue.priority = payload.priority
    if payload.status is not None:
        issue.status = payload.status
    if payload.assignee_id is not None:
        issue.assignee_id = payload.assignee_id

    db.commit()
    db.refresh(issue)
    return issue


@router.delete("/issues/{issue_id}")
def delete_issue(
    issue_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    issue = db.execute(select(Issue).where(Issue.id == issue_id)).scalar_one_or_none()
    if not issue:
        return JSONResponse(
            status_code=status.HTTP_404_NOT_FOUND,
            content={"error": {"code": "issue_not_found", "message": "Issue not found"}},
        )

    membership = get_project_membership(issue.project_id, current_user.id, db)
    is_maintainer = membership.role == ProjectRole.MAINTAINER
    is_reporter = issue.reporter_id == current_user.id
    if not (is_maintainer or is_reporter):
        raise AuthError(code="issue_forbidden", message="Not allowed to delete this issue", status_code=403)

    db.delete(issue)
    db.commit()
    return {"status": "ok"}
