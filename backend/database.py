from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Creates a local SQLite database file named simuweb.db inside the root folder
SQLALCHEMY_DATABASE_URL = "sqlite:///./simuweb.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, 
    connect_args={"check_same_thread": False}  # Required for SQLite with FastAPI
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# All our database tables will inherit from this Base class
Base = declarative_base()

# Dependency helper: opens a DB connection per request and closes it safely afterward
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()