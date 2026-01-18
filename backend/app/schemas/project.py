from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.enums import ProjectRole
from app.schemas.user import UserSummary


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    key: str = Field(min_length=2, max_length=20)
    description: str | None = Field(default=None, max_length=2000)


class ProjectResponse(BaseModel):
    id: int
    name: str
    key: str
    description: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProjectMemberCreate(BaseModel):
    email: EmailStr
    role: ProjectRole = ProjectRole.MEMBER


class ProjectMemberResponse(BaseModel):
    user_id: int
    project_id: int
    role: ProjectRole

    model_config = ConfigDict(from_attributes=True)


class ProjectMemberDetail(BaseModel):
    user: UserSummary
    role: ProjectRole

    model_config = ConfigDict(from_attributes=True)
