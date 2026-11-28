
from sqlmodel import SQLModel, create_engine, Session

# Import models so SQLModel registers all database tables
from app.models import Place, CampusRecord, CampusTimingUpdate

# SQLite database file
DATABASE_URL = "sqlite:///./vit_student_super_app.db"

# SQLite connection configuration
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=True
)


# Create database tables
def create_db_and_tables():
    SQLModel.metadata.create_all(engine)


# Database session
def get_session():
    with Session(engine) as session:
        yield session
