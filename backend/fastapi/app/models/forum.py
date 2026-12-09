from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import UniqueConstraint
from sqlmodel import SQLModel, Field


def utc_now():
    return datetime.now(timezone.utc)


class ForumPost(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    author_id: str = Field(index=True)
    category: str = Field(index=True)
    title: str
    content: str
    status: str = Field(default="pending", index=True)
    created_at: datetime = Field(default_factory=utc_now)
    updated_at: datetime = Field(default_factory=utc_now)


class ForumReply(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    post_id: int = Field(foreign_key="forumpost.id", index=True)
    author_id: str = Field(index=True)
    content: str
    status: str = Field(default="pending", index=True)
    created_at: datetime = Field(default_factory=utc_now)


class ForumVote(SQLModel, table=True):
    __table_args__ = (
        UniqueConstraint("post_id", "user_id"),
    )

    id: Optional[int] = Field(default=None, primary_key=True)
    post_id: int = Field(foreign_key="forumpost.id", index=True)
    user_id: str = Field(index=True)
    created_at: datetime = Field(default_factory=utc_now)


class ForumBookmark(SQLModel, table=True):
    __table_args__ = (
        UniqueConstraint("post_id", "user_id"),
    )

    id: Optional[int] = Field(default=None, primary_key=True)
    post_id: int = Field(foreign_key="forumpost.id", index=True)
    user_id: str = Field(index=True)
    created_at: datetime = Field(default_factory=utc_now)


class ForumReport(SQLModel, table=True):
    __table_args__ = (
        UniqueConstraint("post_id", "reporter_id"),
    )

    id: Optional[int] = Field(default=None, primary_key=True)
    post_id: int = Field(foreign_key="forumpost.id", index=True)
    reporter_id: str = Field(index=True)
    reason: str
    status: str = Field(default="pending", index=True)
    created_at: datetime = Field(default_factory=utc_now)
