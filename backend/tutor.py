"""Context-aware AI Lab Tutor grounded in the Universal Lab State JSON.

Provider priority:
  1. Groq API (GROQ_API_KEY from env or .env) — OpenAI-compatible Chat Completions via stdlib urllib
  2. Gemini API (GEMINI_API_KEY from env or .env) — optional secondary fallback
  3. Smart local guide — always works offline with zero API keys
"""

import json
import os
import re
import urllib.error
import urllib.request
from pathlib import Path
from .schemas import UniversalLabState

GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions"
DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile"
FALLBACK_GROQ_MODELS = (
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "openai/gpt-oss-120b",
)


def _load_dotenv_if_present() -> None:
    """Minimal stdlib .env loader (handles UTF-8 BOM, quotes, and CRLF)."""
    env_path = Path(__file__).resolve().parent.parent / ".env"
    if not env_path.exists():
        return
    try:
        raw = env_path.read_text(encoding="utf-8-sig", errors="ignore")
        for raw_line in raw.splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and val and (key not in os.environ or not os.environ.get(key)):
                os.environ[key] = val
    except Exception:
        pass


def _build_system_prompt(state: UniversalLabState, lab_theory: str, step_hint: str) -> str:
    compact_state = {
        "discipline": state.discipline,
        "experiment": state.experiment,
        "current_step": state.current_step,
        "step_goal": state.step_goal,
        "step_completed": state.step_completed,
        "inputs": state.inputs,
        "outputs": state.outputs,
        "anomalies": state.anomalies,
    }
    return (
        "You are the AI-Assisted Interactive Engineering Simulation and Virtual Laboratory Platform's friendly, beginner-focused AI Engineering Lab Tutor. "
        "Guide the student step by step using their exact live simulation state below. "
        "If the student pastes code for review, explain what it does step-by-step, predict the output, and suggest 1-2 concrete improvements. "
        "Otherwise keep answers concise (2-5 short sentences), explain the physics/math intuition clearly, "
        "and never dump raw JSON back at them.\n\n"
        f"Lab Theory: {lab_theory}\n"
        f"Current Step Hint: {step_hint}\n"
        f"Live Universal Lab State:\n{json.dumps(compact_state, indent=2)}"
    )


def _call_groq_model(api_key: str, model: str, system_prompt: str, message: str) -> str:
    payload = json.dumps(
        {
            "model": model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": message},
            ],
            "temperature": 0.4,
            "max_completion_tokens": 1024,
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        GROQ_CHAT_URL,
        data=payload,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "AI-Virtual-Lab-Tutor/1.0",
        },
        method="POST",
    )

    with urllib.request.urlopen(req, timeout=25) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        msg = data["choices"][0]["message"]
        return (msg.get("content") or "").strip()


def _call_groq(api_key: str, system_prompt: str, message: str) -> tuple[str, str]:
    configured = os.environ.get("GROQ_MODEL", DEFAULT_GROQ_MODEL).strip()
    candidates: list[str] = []
    for m in (configured, *FALLBACK_GROQ_MODELS):
        if m and m not in candidates:
            candidates.append(m)

    last_err = "unknown error"
    for model in candidates:
        try:
            text = _call_groq_model(api_key, model, system_prompt, message)
            if text:
                return text, ""
            last_err = f"{model} returned empty content"
        except urllib.error.HTTPError as e:
            body = ""
            try:
                body = e.read().decode("utf-8", errors="ignore")[:220]
            except Exception:
                pass
            last_err = f"HTTP {e.code} on {model}" + (f": {body}" if body else "")
            if e.code == 401:
                break  # Invalid API key won't succeed on another model
        except Exception as e:
            last_err = f"{type(e).__name__} on {model}"
    return "", last_err


def _local_code_review(message: str, exp_name: str = "") -> str:
    """Give a genuinely useful offline code walkthrough when no live AI API responds."""
    low = message.lower()

    if "bubble" in low or ("arr[j] > arr[j + 1]" in message or "arr[j]>arr[j+1]" in message):
        arr_match = re.search(r"arr\[\]\s*=\s*\{([^}]+)\}", message)
        arr_str = arr_match.group(1).strip() if arr_match else "your array"
        sorted_preview = ""
        if arr_match:
            try:
                nums = [int(x.strip()) for x in arr_match.group(1).split(",") if x.strip()]
                sorted_preview = " ".join(str(x) for x in sorted(nums))
            except Exception:
                pass
        out_line = f"\n• Expected output: Sorted array: {sorted_preview}" if sorted_preview else ""
        return (
            f"Offline Code Review — Bubble Sort on {{{arr_str}}}:\n"
            "• How it works: Outer loop runs n−1 passes; inner loop compares adjacent pairs and swaps them if out of order, moving the largest remaining item to the end each pass."
            f"{out_line}\n"
            "• Complexity: O(n²) worst/average time, O(1) extra space.\n"
            "• Improvements: Add a `swapped` flag for O(n) best-case early exit, and compute array length dynamically instead of hardcoding `n`."
        )

    if "binarysearch" in low or "binary_search" in low or ("lo" in low and "mid" in low and "hi" in low):
        return (
            "Offline Code Review — Binary Search:\n"
            "• How it works: Repeatedly checks the middle element `mid = (lo + hi) / 2` and discards half of the remaining sorted range each step.\n"
            "• Complexity: O(log n) time, O(1) space (requires a sorted input array).\n"
            "• Improvements: Use `mid = lo + (hi - lo) / 2` to avoid integer overflow on very large arrays."
        )

    if "dijkstra" in low:
        return (
            "Offline Code Review — Dijkstra Shortest Path:\n"
            "• How it works: Greedily selects the unvisited vertex with the smallest tentative distance and relaxes its outgoing edges.\n"
            "• Complexity: O((V + E) log V) with a min-heap (or O(V²) with an adjacency matrix).\n"
            "• Improvements: Remember Dijkstra only works with non-negative edge weights; use Bellman-Ford if negative weights exist."
        )

    if "round_robin" in low or "quantum" in low:
        return (
            "Offline Code Review — Round Robin Scheduling:\n"
            "• How it works: Cycles through unfinished processes giving each up to `quantum` ms of CPU time until remaining burst hits 0.\n"
            "• Trade-off: Smaller quantum lowers response time but increases context-switch overhead; larger quantum approaches FCFS."
        )

    if "leaky" in low or "bucket" in low:
        return (
            "Offline Code Review — Leaky Bucket Congestion Control:\n"
            "• How it works: Buffers incoming bursts up to `bucket_size`, drops excess traffic when full, and drains at a steady `output_rate`.\n"
            "• Tip: Try setting incoming bursts higher than output rate to watch packet drops appear."
        )

    if "#include" in low:
        tips = []
        if "scanf" in low:
            tips.append("Check the return value of `scanf` to guard against invalid input.")
        if "malloc" in low and "free" not in low:
            tips.append("Free every `malloc` allocation before exiting.")
        if "return 0;" not in low:
            tips.append("End `main()` with `return 0;` to signal clean exit.")
        tip_text = " ".join(tips) if tips else "Structure looks clean—try compiling with `-Wall -Wextra` and testing edge-case inputs."
        return f"Offline C Code Review ({exp_name or 'C Program'}):\n• Click 'Run Code' to compile & run with gcc.\n• Tip: {tip_text}"

    if "select " in low and "from " in low:
        return (
            "Offline SQL Review:\n"
            "• Your query executes against the pre-loaded SQLite tables (`students`, `employees`).\n"
            "• Tips: Use `WHERE` to filter early, `ORDER BY` for repeatable results, and `EXPLAIN QUERY PLAN` to check index usage."
        )

    if "public class" in low and "static void main" in low:
        return (
            "Offline Java Review:\n"
            "• Click 'Run Code' to compile with `javac` and execute `Main.main`.\n"
            "• Tips: Check array/list bounds and validate any `Scanner` inputs."
        )

    if "<html" in low or "<script" in low:
        return (
            "Offline Web Code Review:\n"
            "• HTML/CSS/JS runs live in the Preview pane; `console.log` and JS errors show in Console Output.\n"
            "• Tips: Use semantic HTML elements and verify event handlers update the DOM cleanly."
        )

    if "def " in low or "print(" in low or "import " in low:
        return (
            f"Offline Python Review ({exp_name or 'Python Script'}):\n"
            "• Click 'Run Code' to execute locally in Python 3 and inspect exact output.\n"
            "• Tips: Check edge cases (empty lists, zero/negative values) and verify loop boundaries."
        )

    return ""


def _local_fallback_reply(message: str, state: UniversalLabState, lab_theory: str, step_hint: str) -> str:
    """Deterministic state-aware reply used when no API key is active or reachable."""
    msg = message.lower()

    if any(w in msg for w in ("review my", "#include", "public class", "select ", "def ", "<html", "print(")):
        code_review = _local_code_review(message, state.experiment)
        if code_review:
            return code_review

    if state.step_completed and any(w in msg for w in ("next", "done", "check", "correct", "right")):
        return (
            f"You've hit the target for Step {state.current_step} in {state.experiment}! "
            "Click 'Next Step →' when you're ready to continue."
        )

    outputs_summary = ", ".join(f"{k.replace('_', ' ')} = {v}" for k, v in state.outputs.items())
    inputs_summary = ", ".join(f"{k.replace('_', ' ')} = {v}" for k, v in state.inputs.items())
    theory_snippet = (lab_theory or "").strip()

    if any(w in msg for w in ("explain", "how this", "how does", "why", "anomaly", "warning")):
        parts = []
        if state.anomalies:
            parts.append(f"Heads up: {' '.join(state.anomalies)}")
        if theory_snippet:
            parts.append(f"Concept: {theory_snippet}")
        if inputs_summary and outputs_summary:
            parts.append(f"With your current inputs ({inputs_summary}), the solver produces {outputs_summary}.")
        elif outputs_summary:
            parts.append(f"Current outputs: {outputs_summary}.")
        if step_hint:
            parts.append(f"Tip: {step_hint}")
        else:
            parts.append("Try dragging one parameter slider at a time and watch how the graph and outputs scale.")
        return "\n\n".join(parts)

    if any(w in msg for w in ("hint", "stuck", "help", "what should")):
        base = (
            f"Current goal: {state.step_goal}"
            if state.step_goal and state.step_goal != "Free Exploration"
            else f"You're in open exploration for {state.experiment}."
        )
        if step_hint:
            base += f"\nHint: {step_hint}"
        if theory_snippet:
            base += f"\nKey idea: {theory_snippet}"
        if state.anomalies:
            base += f"\nWatch out: {state.anomalies[0]}"
        return base

    goal_line = (
        f"For Step {state.current_step}, focus on: {state.step_goal}"
        if state.step_goal and state.step_goal != "Free Exploration"
        else "Adjust any slider or run your code to test how the outputs change."
    )
    return (
        f"Active readings for {state.experiment}: {outputs_summary or 'ready'}.\n"
        f"{goal_line}\n"
        "(Tip: verify GROQ_API_KEY in your project .env file for live Groq AI replies.)"
    )


def generate_tutor_reply(
    message: str,
    state: UniversalLabState,
    lab_theory: str = "",
    step_hint: str = "",
) -> tuple[str, str]:
    """
    Returns (reply_text, mode) where mode is 'groq', 'gemini', or 'local-fallback'.
    """
    _load_dotenv_if_present()
    system_prompt = _build_system_prompt(state, lab_theory, step_hint)

    # 1. Primary: Groq API with automatic model fallback
    groq_key = os.environ.get("GROQ_API_KEY")
    if groq_key:
        text, err = _call_groq(groq_key, system_prompt, message)
        if text:
            return text, "groq"
        fallback = _local_fallback_reply(message, state, lab_theory, step_hint)
        return f"{fallback}\n\n(Live Groq AI unavailable: {err})", "local-fallback"

    # 2. Secondary fallback: Gemini API if configured
    gemini_key = os.environ.get("GEMINI_API_KEY")
    if gemini_key:
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=gemini_key)
            response = client.models.generate_content(
                model="gemini-3.8-flash",
                contents=message,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    temperature=0.4,
                ),
            )
            text = (response.text or "").strip()
            if text:
                return text, "gemini"
        except Exception as exc:
            fallback = _local_fallback_reply(message, state, lab_theory, step_hint)
            return f"{fallback}\n\n(Gemini API skipped: {type(exc).__name__})", "local-fallback"

    # 3. Always-on smart offline fallback
    return _local_fallback_reply(message, state, lab_theory, step_hint), "local-fallback"
