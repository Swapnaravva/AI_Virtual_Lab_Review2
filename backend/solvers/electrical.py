"""Deterministic solvers for Electrical Engineering labs."""

import math


def solve_rlc_resonance(inputs: dict) -> dict:
    """Series RLC circuit AC impedance, phase angle, resonance, and sweep curve."""
    R = float(inputs.get("resistance_ohm", 20))
    L = float(inputs.get("inductance_mh", 100)) / 1000.0
    C = float(inputs.get("capacitance_uf", 25)) / 1_000_000.0
    f = float(inputs.get("frequency_hz", 60))

    anomalies = []
    if R <= 0:
        anomalies.append("Resistance must be greater than 0 Ω to avoid a short circuit.")
        R = 0.01

    xl = 2 * math.pi * f * L
    xc = 1 / (2 * math.pi * f * C)
    z = math.sqrt(R**2 + (xl - xc) ** 2)
    phase_deg = math.degrees(math.atan2((xl - xc), R))
    f0 = 1 / (2 * math.pi * math.sqrt(L * C))

    if abs(phase_deg) > 60:
        anomalies.append(f"High reactive mismatch: Phase angle is {round(phase_deg, 1)}°.")

    # Precompute a smooth impedance curve (10 Hz -> 300 Hz) for frontend graphing
    sweep_freq = []
    sweep_impedance = []
    sweep_phase = []
    for freq in range(10, 305, 5):
        w_l = 2 * math.pi * freq * L
        w_c = 1 / (2 * math.pi * freq * C)
        sweep_freq.append(freq)
        sweep_impedance.append(round(math.sqrt(R**2 + (w_l - w_c) ** 2), 2))
        sweep_phase.append(round(math.degrees(math.atan2((w_l - w_c), R)), 2))

    return {
        "outputs": {
            "inductive_reactance_ohm": round(xl, 2),
            "capacitive_reactance_ohm": round(xc, 2),
            "impedance_ohm": round(z, 2),
            "phase_angle_deg": round(phase_deg, 2),
            "resonant_freq_hz": round(f0, 2),
        },
        "anomalies": anomalies,
        "plot_data": {
            "chart_type": "rlc_sweep",
            "frequencies_hz": sweep_freq,
            "impedances_ohm": sweep_impedance,
            "phases_deg": sweep_phase,
            "current_freq_hz": f,
            "current_impedance_ohm": round(z, 2),
            "resonant_freq_hz": round(f0, 2),
        },
    }
