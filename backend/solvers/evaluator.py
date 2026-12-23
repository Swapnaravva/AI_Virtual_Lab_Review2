"""Evaluates whether a student's live simulation outputs satisfy a step's target_rule."""


def check_step_completed(target_rule: dict | None, outputs: dict) -> bool:
    """
    Checks a LabStep.target_rule dict against solver outputs.

    Supported rule shapes:
      - {"type": "observe"} -> True (reading/observing step)
      - {"output_key": "phase_angle_deg", "min": -2.0, "max": 2.0} -> range check
    """
    if not target_rule:
        return False

    if target_rule.get("type") == "observe":
        return True

    key = target_rule.get("output_key")
    if not key or key not in outputs:
        return False

    value = outputs[key]
    if not isinstance(value, (int, float)):
        return False

    min_val = target_rule.get("min")
    max_val = target_rule.get("max")

    if min_val is not None and value < min_val:
        return False
    if max_val is not None and value > max_val:
        return False
    return True
