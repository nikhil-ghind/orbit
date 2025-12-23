from sqlmodel import create_engine, Session, SQLModel
from app.config import settings

# Create database engine
engine = create_engine(
    settings.database_url,
    echo=settings.environment == "development",
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=10,
)


def get_session():
    """Dependency to get database session."""
    with Session(engine) as session:
        yield session


def init_db():
    """Initialize database tables (for development only)."""
    SQLModel.metadata.create_all(engine)
