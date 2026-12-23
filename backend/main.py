from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional

from fastapi import FastAPI, Depends, HTTPException, Header, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy import or_, text
from sqlalchemy.orm import Session

from .database import get_db, engine
from . import models, schemas, seed_labs
from .auth import (
    hash_password,
    verify_password,
    create_session,
    get_current_student,
    get_optional_student,
)
from .solvers import run_solver
from .solvers.evaluator import check_step_completed
from .code_runner import execute_code
from .tutor import generate_tutor_reply

DEFAULT_SEM_BY_YEAR = {1: "I-I", 2: "II-I", 3: "III-I", 4: "IV-I"}


def _ensure_schema_migrations():
    """Create new auth/progress tables and safely add student_id to ai_chat_logs if missing."""
    models.Base.metadata.create_all(bind=engine)
    with engine.connect() as conn:
        cols = [row[1] for row in conn.execute(text("PRAGMA table_info(ai_chat_logs)")).fetchall()]
        if "student_id" not in cols:
            conn.execute(text("ALTER TABLE ai_chat_logs ADD COLUMN student_id INTEGER"))
            conn.commit()


def _serialize_student(student: models.Student) -> schemas.StudentProfile:
    return schemas.StudentProfile(
        id=student.id,
        full_name=student.full_name,
        email=student.email,
        roll_number=student.roll_number,
        branch=student.branch or "CSE",
        year=student.year or 1,
        semester=student.semester or DEFAULT_SEM_BY_YEAR.get(student.year or 1, "I-I"),
        created_at=(student.created_at or datetime.now(timezone.utc)).isoformat(),
    )


def _compute_streak_days(records: list[models.StudentProgress]) -> int:
    if not records:
        return 0
    active_dates = sorted(
        {
            (r.updated_at.replace(tzinfo=timezone.utc) if r.updated_at.tzinfo is None else r.updated_at).date()
            for r in records
            if r.updated_at
        },
        reverse=True,
    )
    if not active_dates:
        return 0
    today = datetime.now(timezone.utc).date()
    if (today - active_dates[0]).days > 1:
        return 0
    streak = 1
    for i in range(1, len(active_dates)):
        if (active_dates[i - 1] - active_dates[i]).days == 1:
            streak += 1
        else:
            break
    return streak


@asynccontextmanager
async def lifespan(app: FastAPI):
    seed_labs.seed_database()
    _ensure_schema_migrations()
    yield


app = FastAPI(
    title="AI-Assisted Interactive Engineering Simulation and Virtual Laboratory Platform",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.mount("/static", StaticFiles(directory="frontend"), name="static")
app.mount("/css", StaticFiles(directory="frontend/css"), name="css")
app.mount("/js", StaticFiles(directory="frontend/js"), name="js")
app.mount("/assets", StaticFiles(directory="frontend/assets"), name="assets")


@app.get("/")
def serve_workbench():
    return FileResponse("frontend/index.html")


# =====================================================================
# STUDENT AUTHENTICATION
# =====================================================================

@app.post("/api/auth/register", response_model=schemas.AuthResponse)
def register_student(req: schemas.StudentRegisterRequest, db: Session = Depends(get_db)):
    full_name = req.full_name.strip()
    email = req.email.strip().lower()
    roll_number = (req.roll_number or "").strip().upper() or None
    password = req.password

    if len(full_name) < 2:
        raise HTTPException(status_code=400, detail="Please enter your full name.")
    if "@" not in email or len(email) < 5:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if len(password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")

    existing = db.query(models.Student).filter(models.Student.email == email).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    if roll_number:
        existing_roll = db.query(models.Student).filter(models.Student.roll_number == roll_number).first()
        if existing_roll:
            raise HTTPException(status_code=409, detail="This roll number is already registered.")

    year = max(1, min(4, int(req.year or 1)))
    semester = (req.semester or "").strip() or DEFAULT_SEM_BY_YEAR.get(year, "I-I")

    student = models.Student(
        full_name=full_name,
        email=email,
        roll_number=roll_number,
        branch=(req.branch or "CSE").strip(),
        year=year,
        semester=semester,
        password_hash=hash_password(password),
    )
    db.add(student)
    db.commit()
    db.refresh(student)

    token = create_session(db, student)
    return schemas.AuthResponse(token=token, student=_serialize_student(student))


@app.post("/api/auth/login", response_model=schemas.AuthResponse)
def login_student(req: schemas.StudentLoginRequest, db: Session = Depends(get_db)):
    ident = req.identifier.strip()
    if not ident or not req.password:
        raise HTTPException(status_code=400, detail="Please enter both your email/roll number and password.")

    student = (
        db.query(models.Student)
        .filter(
            or_(
                models.Student.email == ident.lower(),
                models.Student.roll_number == ident.upper(),
            )
        )
        .first()
    )
    if not student or not verify_password(req.password, student.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email/roll number or password.")

    token = create_session(db, student)
    return schemas.AuthResponse(token=token, student=_serialize_student(student))


@app.post("/api/auth/logout")
def logout_student(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        sess = db.query(models.AuthSession).filter(models.AuthSession.token == token).first()
        if sess:
            db.delete(sess)
            db.commit()
    return {"ok": True}


@app.get("/api/auth/me", response_model=schemas.StudentProfile)
def get_me(student: models.Student = Depends(get_current_student)):
    return _serialize_student(student)


# =====================================================================
# LABS & SIMULATIONS
# =====================================================================

@app.get("/api/labs")
def get_all_labs(db: Session = Depends(get_db)):
    labs = (
        db.query(models.Lab)
        .order_by(models.Lab.year.asc(), models.Lab.semester.asc(), models.Lab.title.asc())
        .all()
    )
    return [
        {
            "id": lab.id,
            "discipline": lab.discipline,
            "slug": lab.slug,
            "title": lab.title,
            "year": lab.year,
            "semester": lab.semester,
            "branches": lab.branches or ["ALL"],
            "category": lab.category or "Lab",
            "lab_mode": lab.lab_mode or "Interactive Sim",
            "theory": lab.theory,
            "default_config": lab.default_config,
            "experiments": lab.experiments or [],
            "steps": [
                {
                    "step_number": s.step_number,
                    "instruction": s.instruction,
                    "hint": s.hint,
                    "target_rule": s.target_rule,
                }
                for s in sorted(lab.steps, key=lambda x: x.step_number)
            ],
        }
        for lab in labs
    ]


@app.post("/api/simulate", response_model=schemas.UniversalLabState)
def run_simulation(req: schemas.SimulationRequest, db: Session = Depends(get_db)):
    lab = db.query(models.Lab).filter(models.Lab.slug == req.lab_slug).first()
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found")

    exps = lab.experiments or []
    active_exp = None
    if req.experiment_id:
        active_exp = next((e for e in exps if e["id"] == req.experiment_id), None)
    if not active_exp and exps:
        active_exp = exps[0]

    if active_exp:
        solver_key = active_exp.get("solver", "hybrid")
        exp_title = f"{lab.title} — {active_exp['title']}"
        exp_steps = active_exp.get("steps", [])
        result = run_solver(solver_key, req.inputs)
        step_obj = next((s for s in exp_steps if s["step_number"] == req.current_step), None)
        step_goal = step_obj["instruction"] if step_obj else "Free Exploration"
        step_completed = check_step_completed(step_obj.get("target_rule"), result["outputs"]) if step_obj else False
    else:
        exp_title = lab.title
        result = run_solver("hybrid", req.inputs)
        step_obj = next((s for s in lab.steps if s.step_number == req.current_step), None)
        step_goal = step_obj.instruction if step_obj else "Free Exploration"
        step_completed = check_step_completed(step_obj.target_rule, result["outputs"]) if step_obj else False

    return schemas.UniversalLabState(
        discipline=lab.discipline,
        experiment=exp_title,
        current_step=req.current_step,
        step_goal=step_goal,
        inputs=req.inputs,
        outputs=result["outputs"],
        anomalies=result["anomalies"],
        step_completed=step_completed,
        plot_data=result["plot_data"],
    )


@app.post("/api/code/run", response_model=schemas.CodeRunResponse)
def run_student_code(req: schemas.CodeRunRequest):
    return execute_code(req.language, req.code, req.stdin)


# =====================================================================
# STUDENT PROGRESS & LMS DASHBOARD
# =====================================================================

@app.post("/api/progress/save")
def save_progress(
    req: schemas.ProgressSaveRequest,
    student: models.Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    rec = (
        db.query(models.StudentProgress)
        .filter(
            models.StudentProgress.student_id == student.id,
            models.StudentProgress.lab_slug == req.lab_slug,
            models.StudentProgress.experiment_id == req.experiment_id,
        )
        .first()
    )

    total_steps = max(1, req.total_steps or 3)
    computed_status = req.status
    if not computed_status:
        if req.current_step > total_steps:
            computed_status = "completed"
        elif rec and rec.status == "completed":
            computed_status = "completed"
        else:
            computed_status = "in_progress"

    if not rec:
        rec = models.StudentProgress(
            student_id=student.id,
            lab_slug=req.lab_slug,
            experiment_id=req.experiment_id,
            current_step=max(1, req.current_step),
            total_steps=total_steps,
            status=computed_status,
            saved_inputs=req.saved_inputs or {},
            saved_code=req.saved_code,
            last_outputs=req.last_outputs or {},
            completed_at=now if computed_status == "completed" else None,
            updated_at=now,
        )
        db.add(rec)
    else:
        rec.current_step = max(1, req.current_step)
        rec.total_steps = total_steps
        if computed_status == "completed" or rec.status != "completed":
            rec.status = computed_status
        if computed_status == "completed" and not rec.completed_at:
            rec.completed_at = now
        if req.saved_inputs is not None:
            rec.saved_inputs = req.saved_inputs
        if req.saved_code is not None:
            rec.saved_code = req.saved_code
        if req.last_outputs is not None:
            rec.last_outputs = req.last_outputs
        rec.updated_at = now

    db.commit()
    return {
        "ok": True,
        "status": rec.status,
        "current_step": rec.current_step,
        "updated_at": rec.updated_at.isoformat(),
    }


@app.get("/api/progress/experiment")
def get_experiment_progress(
    lab_slug: str = Query(...),
    experiment_id: str = Query(...),
    student: models.Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    rec = (
        db.query(models.StudentProgress)
        .filter(
            models.StudentProgress.student_id == student.id,
            models.StudentProgress.lab_slug == lab_slug,
            models.StudentProgress.experiment_id == experiment_id,
        )
        .first()
    )
    if not rec:
        return {"found": False}
    return {
        "found": True,
        "lab_slug": rec.lab_slug,
        "experiment_id": rec.experiment_id,
        "current_step": rec.current_step,
        "total_steps": rec.total_steps,
        "status": rec.status,
        "saved_inputs": rec.saved_inputs or {},
        "saved_code": rec.saved_code,
        "last_outputs": rec.last_outputs or {},
        "updated_at": rec.updated_at.isoformat() if rec.updated_at else None,
    }


@app.get("/api/dashboard")
def get_student_dashboard(
    student: models.Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    labs = (
        db.query(models.Lab)
        .order_by(models.Lab.year.asc(), models.Lab.semester.asc(), models.Lab.title.asc())
        .all()
    )
    records = (
        db.query(models.StudentProgress)
        .filter(models.StudentProgress.student_id == student.id)
        .order_by(models.StudentProgress.updated_at.desc())
        .all()
    )
    chat_count = (
        db.query(models.AIChatLog)
        .filter(models.AIChatLog.student_id == student.id, models.AIChatLog.role == "user")
        .count()
    )

    lab_map = {lab.slug: lab for lab in labs}
    prog_by_lab = {}
    for rec in records:
        prog_by_lab.setdefault(rec.lab_slug, []).append(rec)

    total_exps = sum(len(lab.experiments or []) for lab in labs)
    completed_exps = sum(1 for r in records if r.status == "completed")
    in_progress_exps = sum(1 for r in records if r.status != "completed")
    completion_pct = round((completed_exps / total_exps) * 100, 1) if total_exps else 0.0

    # Continue Learning item (prefer latest in_progress, fallback to latest overall)
    continue_rec = next((r for r in records if r.status != "completed"), None) or (records[0] if records else None)
    continue_item = None
    if continue_rec and continue_rec.lab_slug in lab_map:
        lab = lab_map[continue_rec.lab_slug]
        exp_obj = next((e for e in (lab.experiments or []) if e.get("id") == continue_rec.experiment_id), None)
        exp_title = exp_obj.get("title") if exp_obj else continue_rec.experiment_id
        total_steps = max(1, continue_rec.total_steps or len((exp_obj or {}).get("steps") or []) or 3)
        step_done = total_steps if continue_rec.status == "completed" else min(continue_rec.current_step, total_steps)
        continue_item = {
            "lab_slug": lab.slug,
            "lab_title": lab.title,
            "year": lab.year,
            "semester": lab.semester,
            "experiment_id": continue_rec.experiment_id,
            "experiment_title": exp_title,
            "current_step": continue_rec.current_step,
            "total_steps": total_steps,
            "step_pct": round((step_done / total_steps) * 100),
            "status": continue_rec.status,
            "updated_at": continue_rec.updated_at.isoformat() if continue_rec.updated_at else None,
        }

    # Year-wise breakdown
    by_year = []
    for y in (1, 2, 3, 4):
        y_labs = [l for l in labs if l.year == y]
        y_total = sum(len(l.experiments or []) for l in y_labs)
        y_slugs = {l.slug for l in y_labs}
        y_done = sum(1 for r in records if r.lab_slug in y_slugs and r.status == "completed")
        y_started = sum(1 for r in records if r.lab_slug in y_slugs)
        by_year.append({
            "year": y,
            "labs_count": len(y_labs),
            "done": y_done,
            "started": y_started,
            "total": y_total,
            "pct": round((y_done / y_total) * 100, 1) if y_total else 0.0,
        })

    # Labs list with per-lab progress for LMS courses panel
    courses = []
    labs_started = 0
    labs_completed = 0
    for lab in labs:
        exps = lab.experiments or []
        l_recs = prog_by_lab.get(lab.slug, [])
        done_count = sum(1 for r in l_recs if r.status == "completed")
        started_count = len(l_recs)
        l_total = len(exps)
        if started_count > 0:
            labs_started += 1
        if l_total > 0 and done_count >= l_total:
            labs_completed += 1
            l_status = "completed"
        elif started_count > 0:
            l_status = "in_progress"
        else:
            l_status = "not_started"

        branches = lab.branches or ["ALL"]
        is_branch_match = ("ALL" in branches) or (student.branch in branches)
        latest_rec = l_recs[0] if l_recs else None

        courses.append({
            "slug": lab.slug,
            "title": lab.title,
            "discipline": lab.discipline,
            "year": lab.year,
            "semester": lab.semester,
            "branches": branches,
            "is_branch_match": is_branch_match,
            "done": done_count,
            "started": started_count,
            "total": l_total,
            "pct": round((done_count / l_total) * 100) if l_total else 0,
            "status": l_status,
            "last_exp_id": latest_rec.experiment_id if latest_rec else (exps[0]["id"] if exps else None),
            "updated_at": latest_rec.updated_at.isoformat() if (latest_rec and latest_rec.updated_at) else None,
        })

    # Recent activity feed (latest 8)
    recent_activity = []
    for rec in records[:8]:
        lab = lab_map.get(rec.lab_slug)
        if not lab:
            continue
        exp_obj = next((e for e in (lab.experiments or []) if e.get("id") == rec.experiment_id), None)
        recent_activity.append({
            "lab_slug": lab.slug,
            "lab_title": lab.title,
            "experiment_id": rec.experiment_id,
            "experiment_title": exp_obj.get("title") if exp_obj else rec.experiment_id,
            "status": rec.status,
            "current_step": rec.current_step,
            "total_steps": rec.total_steps or 3,
            "updated_at": rec.updated_at.isoformat() if rec.updated_at else None,
        })

    return {
        "student": _serialize_student(student).model_dump(),
        "stats": {
            "completed_experiments": completed_exps,
            "in_progress_experiments": in_progress_exps,
            "total_experiments": total_exps,
            "completion_pct": completion_pct,
            "labs_started": labs_started,
            "labs_completed": labs_completed,
            "total_labs": len(labs),
            "streak_days": _compute_streak_days(records),
            "total_ai_chats": chat_count,
        },
        "continue_item": continue_item,
        "by_year": by_year,
        "courses": courses,
        "recent_activity": recent_activity,
    }


# =====================================================================
# AI TUTOR
# =====================================================================

@app.get("/api/tutor/history/{lab_slug}")
def get_tutor_history(
    lab_slug: str,
    student: Optional[models.Student] = Depends(get_optional_student),
    db: Session = Depends(get_db),
):
    q = db.query(models.AIChatLog).filter(models.AIChatLog.lab_slug == lab_slug)
    if student:
        q = q.filter(models.AIChatLog.student_id == student.id)
    else:
        q = q.filter(models.AIChatLog.student_id.is_(None))
    logs = q.order_by(models.AIChatLog.id.asc()).limit(40).all()
    return [{"id": log.id, "role": log.role, "message": log.message} for log in logs]


@app.post("/api/tutor/chat", response_model=schemas.TutorChatResponse)
def tutor_chat(
    req: schemas.TutorChatRequest,
    student: Optional[models.Student] = Depends(get_optional_student),
    db: Session = Depends(get_db),
):
    lab = db.query(models.Lab).filter(models.Lab.slug == req.lab_slug).first()
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found")

    step_obj = next((s for s in lab.steps if s.step_number == req.state.current_step), None)
    step_hint = step_obj.hint if step_obj else ""
    snapshot = req.state.model_dump(exclude={"plot_data"})
    student_id = student.id if student else None

    db.add(
        models.AIChatLog(
            lab_slug=req.lab_slug,
            student_id=student_id,
            role="user",
            message=req.message,
            state_snapshot=snapshot,
        )
    )

    reply, mode = generate_tutor_reply(
        message=req.message,
        state=req.state,
        lab_theory=lab.theory or "",
        step_hint=step_hint,
    )

    assistant_log = models.AIChatLog(
        lab_slug=req.lab_slug,
        student_id=student_id,
        role="assistant",
        message=reply,
        state_snapshot=snapshot,
    )
    db.add(assistant_log)
    db.commit()
    db.refresh(assistant_log)

    return schemas.TutorChatResponse(reply=reply, mode=mode, history_id=assistant_log.id)
