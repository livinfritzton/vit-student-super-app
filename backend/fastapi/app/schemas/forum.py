from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


ForumCategory = Literal[
    "Academic Doubts",
    "Study Resources",
    "Lost & Found",
    "Borrow & Lend",
    "Campus Help",
    "General Discussion",
]

CATEGORIES = [
    "Academic Doubts",
    "Study Resources",
    "Lost & Found",
    "Borrow & Lend",
    "Campus Help",
    "General Discussion",
]


class PostCreate(BaseModel):
    category: ForumCategory
    title: str = Field(min_length=5, max_length=150)
    content: str = Field(min_length=10, max_length=3000)


class ReplyCreate(BaseModel):
    content: str = Field(min_length=2, max_length=1500)


class ReportCreate(BaseModel):
    reason: Literal[
        "Spam",
        "Harassment",
        "Personal information",
        "Inappropriate content",
        "Misinformation",
        "Other",
    ]


class PostResponse(BaseModel):
    id: int
    category: ForumCategory
    title: str
    content: str
    author: str
    created_at: datetime
    votes: int = 0
    reply_count: int = 0
    is_demo: bool = True


class ReplyResponse(BaseModel):
    id: int
    post_id: int
    author: str
    content: str
    created_at: datetime
    is_demo: bool = True
