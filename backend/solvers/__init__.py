"""Registry mapping lab & experiment slugs to deterministic pure-Python solvers."""

from .electrical import solve_rlc_resonance
from .physics import solve_thin_lens_optics
from .curriculum_solvers import (
    solve_acid_base_titration,
    solve_diode_vi_curve,
    solve_logic_gates,
    solve_signals_sampling,
    solve_cpu_scheduling,
    solve_network_leaky_bucket,
    solve_crypto_rsa,
    solve_ml_gradient_descent,
    solve_am_modulation,
    solve_555_astable,
    solve_dc_motor_speed,
    solve_algorithm_complexity,
    solve_hybrid_sandbox,
)
from .multi_solvers import (
    solve_diffie_hellman,
    solve_opamp_gain,
    solve_active_filter,
    solve_fm_modulation,
    solve_kmeans_elbow,
    solve_crc_error,
    solve_dijkstra_hops,
    solve_normal_stats,
)

# Direct solver names usable by any experiment inside any lab
SOLVER_BY_NAME = {
    "rlc": solve_rlc_resonance,
    "thin_lens": solve_thin_lens_optics,
    "titration": solve_acid_base_titration,
    "diode": solve_diode_vi_curve,
    "logic_gates": solve_logic_gates,
    "sampling": solve_signals_sampling,
    "cpu_scheduling": solve_cpu_scheduling,
    "leaky_bucket": solve_network_leaky_bucket,
    "rsa_caesar": solve_crypto_rsa,
    "diffie_hellman": solve_diffie_hellman,
    "gradient_descent": solve_ml_gradient_descent,
    "kmeans_elbow": solve_kmeans_elbow,
    "normal_stats": solve_normal_stats,
    "am_mod": solve_am_modulation,
    "fm_mod": solve_fm_modulation,
    "timer_555": solve_555_astable,
    "opamp": solve_opamp_gain,
    "active_filter": solve_active_filter,
    "dc_motor": solve_dc_motor_speed,
    "complexity": solve_algorithm_complexity,
    "crc": solve_crc_error,
    "dijkstra": solve_dijkstra_hops,
    "hybrid": solve_hybrid_sandbox,
}


def run_solver(solver_key: str, inputs: dict) -> dict:
    """Runs the deterministic solver for a given solver name or fallback."""
    solver = SOLVER_BY_NAME.get(solver_key, solve_hybrid_sandbox)
    return solver(inputs)
