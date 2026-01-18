from sqlalchemy import Enum, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.enums import ProjectRole


class ProjectMember(Base):
    """Membership and role within a project."""

    __tablename__ = "project_members"

    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id"), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    role: Mapped[ProjectRole] = mapped_column(
        Enum(ProjectRole, name="project_role", values_callable=lambda obj: [e.value for e in obj]),
        nullable=False,
        default=ProjectRole.MEMBER,
    )

    project = relationship("Project", back_populates="members")
    user = relationship("User", back_populates="project_memberships")
