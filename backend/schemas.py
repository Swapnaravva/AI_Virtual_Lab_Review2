from pydantic import BaseModel
from typing import Dict, Any, List, Optional


class UniversalLabState(BaseModel):
    """The standardized JSON packet shared between Frontend UI, Solvers, DB, and AI Tutor."""
    session_id: Optional[int] = None
    discipline: str
    experiment: str
    current_step: int = 1
    step_goal: str = ""
    inputs: Dict[str, Any]
    outputs: Dict[str, Any]
    anomalies: List[str] = []
    step_completed: bool = False
    plot_data: Dict[str, Any] = {}


class SimulationRequest(BaseModel):
    lab_slug: str
    experiment_id: Optional[str] = None
    inputs: Dict[str, Any]
    current_step: int = 1


class CodeRunRequest(BaseModel):
    language: str
    code: str
    stdin: str = ""


class CodeRunResponse(BaseModel):
    language: str
    stdout: str = ""
    stderr: str = ""
    exit_code: int = 0
    table: Optional[Dict[str, Any]] = None


class TutorChatRequest(BaseModel):
    lab_slug: str
    message: str
    state: UniversalLabState


class TutorChatResponse(BaseModel):
    reply: str
    mode: str
    history_id: int


# ---------- Student Auth & LMS Dashboard Schemas ----------

class StudentRegisterRequest(BaseModel):
    full_name: str
    email: str
    password: str
    roll_number: Optional[str] = None
    branch: str = "CSE"
    year: int = 1
    semester: Optional[str] = None


class StudentLoginRequest(BaseModel):
    identifier: str  # email or roll number
    password: str


class StudentProfile(BaseModel):
    id: int
    full_name: str
    email: str
    roll_number: Optional[str] = None
    branch: str
    year: int
    semester: str
    created_at: str


class AuthResponse(BaseModel):
    token: str
    student: StudentProfile


class ProgressSaveRequest(BaseModel):
    lab_slug: str
    experiment_id: str
    current_step: int = 1
    total_steps: int = 10
    status: Optional[str] = None  # "in_progress" or "completed"
    saved_inputs: Dict[str, Any] = {}
    saved_code: Optional[str] = None
    last_outputs: Dict[str, Any] = {}
