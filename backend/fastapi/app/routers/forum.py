from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query

from app.schemas.forum import (
    CATEGORIES,
    ForumCategory,
    PostResponse,
    ReplyResponse,
)

router = APIRouter(
    prefix="/forum",
    tags=["Campus Connect"],
)

DEMO_TIME = datetime(2026, 12, 9, tzinfo=timezone.utc)

DEMO_POSTS = [
    PostResponse(
        id=1,
        category="Academic Doubts",
        title="How to understand pointers in C?",
        content="What is a good approach to learning pointers and arrays?",
        author="Demo Student A",
        created_at=DEMO_TIME,
        votes=12,
        reply_count=1,
    ),
    PostResponse(
        id=2,
        category="Study Resources",
        title="Probability and Statistics practice",
        content="Looking for textbook recommendations and practice exercises.",
        author="Demo Student B",
        created_at=DEMO_TIME,
        votes=8,
    ),
    PostResponse(
        id=3,
        category="Lost & Found",
        title="Calculator found near AB1",
        content="The calculator has been handed to the campus lost-and-found desk.",
        author="Demo Student C",
        created_at=DEMO_TIME,
        votes=5,
    ),
    PostResponse(
        id=4,
        category="Borrow & Lend",
        title="Engineering drawing equipment",
        content="Does the campus library provide equipment lending services?",
        author="Demo Student D",
        created_at=DEMO_TIME,
        votes=3,
    ),
    PostResponse(
        id=5,
        category="Campus Help",
        title="Finding classrooms in AB2",
        content="Where can students find the academic block directory?",
        author="Demo Student E",
        created_at=DEMO_TIME,
        votes=6,
    ),
    PostResponse(
        id=6,
        category="General Discussion",
        title="Ideas for student hackathon projects",
        content="What are some useful project themes for beginner developers?",
        author="Demo Student F",
        created_at=DEMO_TIME,
        votes=9,
    ),
]

DEMO_REPLIES = [
    ReplyResponse(
        id=1,
        post_id=1,
        author="Demo Student B",
        content="Start with memory addresses and small array examples.",
        created_at=DEMO_TIME,
    ),
]


@router.get("/categories")
def get_categories():
    return {
        "categories": CATEGORIES,
        "demo_mode": True,
    }


@router.get("/posts", response_model=list[PostResponse])
def get_posts(
    category: ForumCategory | None = None,
    search: str = Query(default="", max_length=150),
    sort: str = Query(default="latest", pattern="^(latest|popular)$"),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=50),
):
    posts = list(DEMO_POSTS)

    if category:
        posts = [p for p in posts if p.category == category]

    term = search.strip().lower()

    if term:
        posts = [
            p for p in posts
            if term in f"{p.title} {p.content} {p.category}".lower()
        ]

    if sort == "popular":
        posts.sort(key=lambda p: (p.votes, p.id), reverse=True)
    else:
        posts.sort(
            key=lambda p: (p.created_at, p.id),
            reverse=True,
        )

    return posts[offset:offset + limit]


@router.get("/posts/{post_id}", response_model=PostResponse)
def get_post(post_id: int):
    for post in DEMO_POSTS:
        if post.id == post_id:
            return post

    raise HTTPException(
        status_code=404,
        detail="Discussion not found",
    )


@router.get(
    "/posts/{post_id}/replies",
    response_model=list[ReplyResponse],
)
def get_replies(post_id: int):
    get_post(post_id)

    return [
        reply for reply in DEMO_REPLIES
        if reply.post_id == post_id
    ]
