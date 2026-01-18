from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, get_project_membership
from app.db.session import get_db
from app.models.comment import Comment
from app.models.issue import Issue
from app.models.user import User
from app.schemas.comment import CommentCreate, CommentResponse


router = APIRouter(prefix="/api/issues", tags=["comments"])


@router.get("/{issue_id}/comments", response_model=list[CommentResponse])
def list_comments(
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
    get_project_membership(issue.project_id, current_user.id, db)

    comments = (
        db.execute(
            select(Comment)
            .options(joinedload(Comment.author))
            .where(Comment.issue_id == issue_id)
            .order_by(Comment.created_at.asc())
        )
        .scalars()
        .all()
    )
    return comments


@router.post("/{issue_id}/comments", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
def add_comment(
    issue_id: int,
    payload: CommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    issue = db.execute(select(Issue).where(Issue.id == issue_id)).scalar_one_or_none()
    if not issue:
        return JSONResponse(
            status_code=status.HTTP_404_NOT_FOUND,
            content={"error": {"code": "issue_not_found", "message": "Issue not found"}},
        )
    get_project_membership(issue.project_id, current_user.id, db)

    comment = Comment(issue_id=issue_id, author_id=current_user.id, body=payload.body.strip())
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return comment
