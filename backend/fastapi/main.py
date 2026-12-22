from app.seed import seed_campus_data
from app.routers.cgpa import router as cgpa_router

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import create_db_and_tables
from app.routers.places import router as places_router
from app.routers.transport import router as transport_router
from app.routers.campus import router as campus_router
from app.routers.attendance import router as attendance_router


app = FastAPI(
    title="VIT Student Super App API",
    description="Backend API for VIT Chennai Student Super App",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(places_router)
app.include_router(transport_router)
app.include_router(campus_router)
app.include_router(attendance_router)


@app.on_event("startup")
def on_startup():
    create_db_and_tables()
    seed_campus_data()


@app.get("/")
def home():
    return {
        "message": "Welcome to VIT Student Super App API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "database": "connected"
    }

app.include_router(cgpa_router)

from app.routers.academic_blocks import router as academic_blocks_router

app.include_router(academic_blocks_router)

from app.routers.timetable import router as timetable_router

app.include_router(timetable_router)
from app.routers.forum import router as forum_router

app.include_router(forum_router)


from app.routers.ebooks import router as ebooks_router
from app.routers.sports import router as sports_router

app.include_router(ebooks_router)
app.include_router(sports_router)


from app.routers.auth import router as auth_router
app.include_router(auth_router)

from app.routers.examination import router as examination_router
app.include_router(examination_router)
from app.routers.academic import router as academic_router

app.include_router(academic_router)

from app.routers.academic_import import router as academic_import_router
app.include_router(academic_import_router)

from app.routers.academic_gpa import router as academic_gpa_router
app.include_router(academic_gpa_router)
