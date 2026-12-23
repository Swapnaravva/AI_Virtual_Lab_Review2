"""Zero-budget local code runner for programming labs (Python, SQLite, C, Java, HTML)."""

import shutil
import sqlite3
import subprocess
import sys
import tempfile
import os


MAX_OUTPUT = 4000
TIMEOUT_SEC = 4
COMPILE_TIMEOUT_SEC = 25


def _seed_sample_db(conn: sqlite3.Connection) -> None:
    """Creates realistic sample tables so students can run SQL queries immediately."""
    cur = conn.cursor()
    cur.executescript(
        """
        CREATE TABLE students (
            roll_no INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            branch TEXT NOT NULL,
            year INTEGER NOT NULL,
            cgpa REAL NOT NULL
        );
        INSERT INTO students VALUES
            (101, 'Aarav', 'CSE', 3, 8.7),
            (102, 'Diya', 'ECE', 2, 9.1),
            (103, 'Kiran', 'CSE (AI&ML)', 3, 8.4),
            (104, 'Meera', 'IT', 4, 8.9),
            (105, 'Rohan', 'EEE', 2, 7.8),
            (106, 'Sneha', 'CSD', 3, 9.3),
            (107, 'Vikram', 'CSE', 1, 8.2);

        CREATE TABLE employees (
            emp_id INTEGER PRIMARY KEY,
            emp_name TEXT NOT NULL,
            dept TEXT NOT NULL,
            salary INTEGER NOT NULL
        );
        INSERT INTO employees VALUES
            (1, 'Ananya', 'Engineering', 75000),
            (2, 'Karthik', 'Data Science', 88000),
            (3, 'Lakshmi', 'Engineering', 82000),
            (4, 'Suresh', 'QA', 60000),
            (5, 'Priya', 'Data Science', 92000);
        """
    )
    conn.commit()


def run_sql_code(code: str) -> dict:
    """Runs student SQL against a fresh in-memory SQLite database."""
    conn = sqlite3.connect(":memory:")
    _seed_sample_db(conn)
    cur = conn.cursor()

    try:
        statements = [s.strip() for s in code.split(";") if s.strip()]
        if not statements:
            return {"stdout": "", "stderr": "No SQL statements found.", "exit_code": 1, "table": None}

        last_table = None
        output_lines = []
        for stmt in statements:
            cur.execute(stmt)
            if cur.description:
                cols = [d[0] for d in cur.description]
                rows = cur.fetchmany(50)
                last_table = {"columns": cols, "rows": [list(r) for r in rows]}
                header = " | ".join(cols)
                sep = "-+-".join("-" * max(len(c), 4) for c in cols)
                body = [" | ".join(str(x) for x in row) for row in rows]
                output_lines.append(f"{header}\n{sep}\n" + "\n".join(body))
            else:
                output_lines.append(f"OK ({cur.rowcount} row(s) affected)")
        conn.commit()
        return {
            "stdout": "\n\n".join(output_lines)[:MAX_OUTPUT],
            "stderr": "",
            "exit_code": 0,
            "table": last_table,
        }
    except Exception as e:
        return {"stdout": "", "stderr": f"SQL Error: {e}", "exit_code": 1, "table": None}
    finally:
        conn.close()


def run_python_code(code: str, stdin: str = "") -> dict:
    """Runs student Python code in an isolated subprocess with optional stdin and timeout."""
    try:
        proc = subprocess.run(
            [sys.executable, "-I", "-c", code],
            input=stdin or "",
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SEC,
        )
        return {
            "stdout": (proc.stdout or "")[:MAX_OUTPUT],
            "stderr": (proc.stderr or "")[:MAX_OUTPUT],
            "exit_code": proc.returncode,
            "table": None,
        }
    except subprocess.TimeoutExpired:
        return {
            "stdout": "",
            "stderr": f"Execution timed out after {TIMEOUT_SEC}s (check for infinite loops or missing stdin input).",
            "exit_code": 124,
            "table": None,
        }
    except Exception as e:
        return {"stdout": "", "stderr": str(e), "exit_code": 1, "table": None}


def run_c_code(code: str, stdin: str = "") -> dict:
    """Compiles and runs C if gcc is installed locally with optional stdin."""
    gcc = shutil.which("gcc")
    if not gcc:
        return {
            "stdout": "",
            "stderr": (
                "Local C compiler (gcc) is not installed on this PC.\n"
                "Click 'Review with AI' to trace outputs and spot errors for free, "
                "or install MinGW-w64 / TDM-GCC to run C natively."
            ),
            "exit_code": 127,
            "table": None,
        }
    try:
        with tempfile.TemporaryDirectory() as tmp:
            src = os.path.join(tmp, "main.c")
            exe = os.path.join(tmp, "main.exe" if os.name == "nt" else "main")
            with open(src, "w", encoding="utf-8") as f:
                f.write(code)
            comp = subprocess.run([gcc, src, "-o", exe], capture_output=True, text=True, timeout=COMPILE_TIMEOUT_SEC)
            if comp.returncode != 0:
                return {"stdout": "", "stderr": comp.stderr[:MAX_OUTPUT], "exit_code": comp.returncode, "table": None}
            run = subprocess.run([exe], input=stdin or "", capture_output=True, text=True, timeout=TIMEOUT_SEC)
            return {"stdout": run.stdout[:MAX_OUTPUT], "stderr": run.stderr[:MAX_OUTPUT], "exit_code": run.returncode, "table": None}
    except subprocess.TimeoutExpired:
        return {
            "stdout": "",
            "stderr": "C compilation or execution timed out (check for infinite loops or missing stdin input).",
            "exit_code": 124,
            "table": None,
        }
    except Exception as e:
        return {"stdout": "", "stderr": str(e)[:MAX_OUTPUT], "exit_code": 1, "table": None}


def run_java_code(code: str, stdin: str = "") -> dict:
    """Compiles and runs Java if javac is installed locally with optional stdin."""
    javac = shutil.which("javac")
    java = shutil.which("java")
    if not javac or not java:
        return {
            "stdout": "",
            "stderr": (
                "Local Java compiler (javac / JDK) is not installed on this PC (only JRE was found).\n"
                "Click 'Review with AI' to trace outputs and check syntax for free, "
                "or install OpenJDK to compile Java locally."
            ),
            "exit_code": 127,
            "table": None,
        }
    try:
        with tempfile.TemporaryDirectory() as tmp:
            src = os.path.join(tmp, "Main.java")
            with open(src, "w", encoding="utf-8") as f:
                f.write(code)
            comp = subprocess.run([javac, src], capture_output=True, text=True, timeout=COMPILE_TIMEOUT_SEC)
            if comp.returncode != 0:
                return {"stdout": "", "stderr": comp.stderr[:MAX_OUTPUT], "exit_code": comp.returncode, "table": None}
            run = subprocess.run([java, "-cp", tmp, "Main"], input=stdin or "", capture_output=True, text=True, timeout=TIMEOUT_SEC)
            return {"stdout": run.stdout[:MAX_OUTPUT], "stderr": run.stderr[:MAX_OUTPUT], "exit_code": run.returncode, "table": None}
    except subprocess.TimeoutExpired:
        return {
            "stdout": "",
            "stderr": "Java compilation or execution timed out (check for infinite loops or missing stdin input).",
            "exit_code": 124,
            "table": None,
        }
    except Exception as e:
        return {"stdout": "", "stderr": str(e)[:MAX_OUTPUT], "exit_code": 1, "table": None}


def execute_code(language: str, code: str, stdin: str = "") -> dict:
    lang = (language or "python").lower().strip()
    if lang == "python":
        res = run_python_code(code, stdin)
    elif lang == "sql":
        res = run_sql_code(code)
    elif lang == "c":
        res = run_c_code(code, stdin)
    elif lang == "java":
        res = run_java_code(code, stdin)
    elif lang == "html":
        res = {"stdout": "Rendered live in preview frame.", "stderr": "", "exit_code": 0, "table": None}
    else:
        res = {"stdout": "", "stderr": f"Unsupported language: {language}", "exit_code": 1, "table": None}
    res["language"] = lang
    return res
