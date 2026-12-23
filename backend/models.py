from sqlalchemy import Column, Integer, String, Text, JSON, ForeignKey, DateTime, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from .database import Base


class Lab(Base):
    """Stores metadata, taxonomy, theory, and multiple experiments for each lab/workshop."""
    __tablename__ = "labs"

    id = Column(Integer, primary_key=True, index=True)
    discipline = Column(String(50), index=True)   # e.g., "Physics", "Electrical", "CS", "ECE"
    slug = Column(String(100), unique=True, index=True)  # e.g., "computer-networks-lab"
    title = Column(String(150))
    year = Column(Integer, index=True, default=1)        # 1, 2, 3, 4
    semester = Column(String(10), index=True, default="I-I")  # I-I .. IV-I
    branches = Column(JSON, default=lambda: ["ALL"])     # e.g., ["ALL"] or ["CSE", "IT"]
    category = Column(String(30), default="Lab")         # "Lab" or "Workshop"
    lab_mode = Column(String(40), default="Interactive Sim")  # "Interactive Sim", "Hybrid Sim", "AI Practice"
    theory = Column(Text)
    default_config = Column(JSON)
    experiments = Column(JSON, default=list)

    steps = relationship("LabStep", back_populates="lab", cascade="all, delete-orphan")


class LabStep(Base):
    """Stores legacy/fallback step instructions."""
    __tablename__ = "lab_steps"

    id = Column(Integer, primary_key=True, index=True)
    lab_id = Column(Integer, ForeignKey("labs.id"))
    step_number = Column(Integer)
    instruction = Column(Text)
    target_rule = Column(JSON)
    hint = Column(Text)

    lab = relationship("Lab", back_populates="steps")


class Student(Base):
    """Registered student account for personalized LMS progress & resume state."""
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(160), unique=True, index=True, nullable=False)
    roll_number = Column(String(50), unique=True, index=True, nullable=True)
    branch = Column(String(40), default="CSE")
    year = Column(Integer, default=1)
    semester = Column(String(10), default="I-I")
    password_hash = Column(String(256), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    last_login_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    sessions = relationship("AuthSession", back_populates="student", cascade="all, delete-orphan")
    progress_records = relationship("StudentProgress", back_populates="student", cascade="all, delete-orphan")


class AuthSession(Base):
    """Persistent login token for student sessions."""
    __tablename__ = "auth_sessions"

    id = Column(Integer, primary_key=True, index=True)
    token = Column(String(128), unique=True, index=True, nullable=False)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False, index=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    expires_at = Column(DateTime, nullable=False)

    student = relationship("Student", back_populates="sessions")


class StudentProgress(Base):
    """Tracks exact per-student, per-experiment resume state (step, sliders, code, completion)."""
    __tablename__ = "student_progress"
    __table_args__ = (
        UniqueConstraint("student_id", "lab_slug", "experiment_id", name="uq_student_lab_exp"),
    )

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False, index=True)
    lab_slug = Column(String(100), nullable=False, index=True)
    experiment_id = Column(String(100), nullable=False, index=True)
    current_step = Column(Integer, default=1)
    total_steps = Column(Integer, default=3)
    status = Column(String(20), default="in_progress")  # "in_progress" or "completed"
    saved_inputs = Column(JSON, default=dict)
    saved_code = Column(Text, nullable=True)
    last_outputs = Column(JSON, default=dict)
    completed_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    student = relationship("Student", back_populates="progress_records")


class ExperimentSession(Base):
    """Tracks a student's active experiment and stores their live Universal JSON snapshot."""
    __tablename__ = "experiment_sessions"

    id = Column(Integer, primary_key=True, index=True)
    student_name = Column(String(100), default="Student")
    lab_id = Column(Integer, ForeignKey("labs.id"))
    current_step = Column(Integer, default=1)
    live_state_json = Column(JSON)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class AIChatLog(Base):
    """Stores AI Lab Tutor conversations alongside the live Universal Lab State snapshot."""
    __tablename__ = "ai_chat_logs"

    id = Column(Integer, primary_key=True, index=True)
    lab_slug = Column(String(100), index=True)
    student_id = Column(Integer, nullable=True, index=True)
    role = Column(String(20))
    message = Column(Text)
    state_snapshot = Column(JSON)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
