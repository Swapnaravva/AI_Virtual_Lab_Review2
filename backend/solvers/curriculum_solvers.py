"""Zero-budget pure-Python deterministic solvers for the engineering virtual laboratory platform."""

import math


def solve_acid_base_titration(inputs: dict) -> dict:
    """Strong acid (HCl) vs strong base (NaOH) titration curve."""
    acid_vol_ml = float(inputs.get("acid_vol_ml", 25.0))
    acid_m = float(inputs.get("acid_molarity", 0.1))
    base_m = float(inputs.get("base_molarity", 0.1))
    added_base_ml = float(inputs.get("added_base_ml", 10.0))

    eq_vol = (acid_vol_ml * acid_m) / max(base_m, 1e-6)

    def calc_ph(vb):
        n_acid = acid_vol_ml * acid_m
        n_base = vb * base_m
        total_v = acid_vol_ml + vb
        if abs(n_acid - n_base) < 1e-6:
            return 7.0
        if n_acid > n_base:
            h_conc = max((n_acid - n_base) / total_v, 1e-7)
            return -math.log10(h_conc)
        oh_conc = max((n_base - n_acid) / total_v, 1e-7)
        return 14.0 + math.log10(oh_conc)

    ph = round(calc_ph(added_base_ml), 2)
    indicator = "Colorless (Acidic)" if ph < 8.2 else ("Light Pink (Endpoint)" if ph <= 9.5 else "Dark Pink (Basic)")
    anomalies = []
    if added_base_ml > eq_vol * 1.4:
        anomalies.append("Overshot equivalence point — solution is strongly basic.")

    xs = [round(i * (eq_vol * 2.0) / 50.0, 2) for i in range(51)]
    ys = [round(calc_ph(x), 2) for x in xs]

    return {
        "outputs": {
            "current_ph": ph,
            "equivalence_vol_ml": round(eq_vol, 2),
            "indicator_color": indicator,
        },
        "anomalies": anomalies,
        "plot_data": {
            "chart_type": "generic_curve",
            "title": "Acid-Base Titration Curve (pH vs Base Added mL)",
            "x_label": "NaOH Added (mL)",
            "y_label": "pH",
            "x": xs,
            "y": ys,
            "y_min": 0,
            "y_max": 14,
            "marker_x": added_base_ml,
            "marker_y": ph,
            "guide_x": round(eq_vol, 2),
            "guide_label": f"Eq ≈ {round(eq_vol, 1)} mL",
        },
    }


def solve_diode_vi_curve(inputs: dict) -> dict:
    """Shockley diode equation forward I-V curve."""
    voltage = float(inputs.get("voltage_v", 0.65))
    temp_c = float(inputs.get("temp_c", 27.0))
    n_factor = float(inputs.get("ideality", 1.5))

    temp_k = temp_c + 273.15
    vt = (1.380649e-23 * temp_k) / 1.602176634e-19
    i_s = 1e-12

    def current_ma(v):
        val = i_s * (math.exp(min(v / (n_factor * vt), 32)) - 1.0) * 1000.0
        return min(val, 100.0)

    curr = round(current_ma(voltage), 3)
    region = "Reverse/Cut-off" if voltage < 0.4 else ("Knee Region" if voltage < 0.72 else "Forward Conduction")
    anomalies = []
    if curr >= 80.0:
        anomalies.append("High diode current — add a series limiting resistor to prevent thermal damage!")

    xs = [round(i * 1.0 / 50.0, 2) for i in range(51)]
    ys = [round(current_ma(x), 3) for x in xs]

    return {
        "outputs": {
            "diode_current_ma": curr,
            "thermal_voltage_mv": round(vt * 1000, 2),
            "operating_region": region,
        },
        "anomalies": anomalies,
        "plot_data": {
            "chart_type": "generic_curve",
            "title": "PN Junction Diode I-V Characteristic (mA vs V)",
            "x_label": "Voltage (V)",
            "y_label": "Current (mA)",
            "x": xs,
            "y": ys,
            "y_min": 0,
            "y_max": 100,
            "marker_x": voltage,
            "marker_y": curr,
            "guide_x": 0.7,
            "guide_label": "Knee ≈ 0.7 V",
        },
    }


def solve_logic_gates(inputs: dict) -> dict:
    """Boolean logic gate evaluator & visual bar states."""
    a = 1 if float(inputs.get("input_a", 1)) >= 0.5 else 0
    b = 1 if float(inputs.get("input_b", 0)) >= 0.5 else 0

    out_and = a & b
    out_or = a | b
    out_xor = a ^ b
    out_nand = 1 - out_and
    out_nor = 1 - out_or
    out_xnor = 1 - out_xor

    return {
        "outputs": {
            "AND": out_and,
            "OR": out_or,
            "XOR": out_xor,
            "NAND": out_nand,
            "NOR": out_nor,
            "XNOR": out_xnor,
        },
        "anomalies": [],
        "plot_data": {
            "chart_type": "bar_chart",
            "title": f"Logic Gate Outputs for A={a}, B={b} (1 = HIGH, 0 = LOW)",
            "labels": ["A", "B", "AND", "OR", "XOR", "NAND", "NOR", "XNOR"],
            "values": [a, b, out_and, out_or, out_xor, out_nand, out_nor, out_xnor],
            "y_max": 1.2,
        },
    }


def solve_signals_sampling(inputs: dict) -> dict:
    """Dual-frequency signal superposition & Nyquist sampling theorem check."""
    sig_freq = float(inputs.get("signal_freq_hz", 5.0))
    sample_freq = float(inputs.get("sample_freq_hz", 12.0))
    amp = float(inputs.get("amplitude", 1.0))

    nyquist = 2.0 * sig_freq
    ratio = round(sample_freq / max(sig_freq, 0.1), 2)
    aliased = sample_freq < nyquist
    anomalies = []
    if aliased:
        anomalies.append(f"Aliasing detected! Sampling rate ({sample_freq} Hz) is below Nyquist rate ({nyquist} Hz).")

    xs = [round(i / 100.0, 3) for i in range(101)]
    y_sig = [round(amp * math.sin(2 * math.pi * sig_freq * t), 3) for t in xs]
    y_env = [round(amp * math.cos(2 * math.pi * max(abs(sample_freq - sig_freq), 0.1) * t) if aliased else amp * math.sin(2 * math.pi * sig_freq * t), 3) for t in xs]

    return {
        "outputs": {
            "nyquist_rate_hz": nyquist,
            "fs_over_fm": ratio,
            "status": "Aliasing (Under-sampled)" if aliased else "Safe (No Aliasing)",
        },
        "anomalies": anomalies,
        "plot_data": {
            "chart_type": "dual_wave",
            "title": "Signal Waveform & Reconstructed Envelope",
            "x": xs,
            "y1": y_sig,
            "y2": y_env,
            "y1_label": "Input Signal",
            "y2_label": "Reconstructed",
        },
    }


def solve_cpu_scheduling(inputs: dict) -> dict:
    """CPU scheduling comparison (FCFS vs SJF vs Round Robin)."""
    p1 = int(float(inputs.get("burst_p1", 8)))
    p2 = int(float(inputs.get("burst_p2", 4)))
    p3 = int(float(inputs.get("burst_p3", 6)))
    p4 = int(float(inputs.get("burst_p4", 2)))
    quantum = max(1, int(float(inputs.get("quantum", 3))))

    bursts = [p1, p2, p3, p4]

    # FCFS
    wt_fcfs, t = [], 0
    for b in bursts:
        wt_fcfs.append(t)
        t += b
    avg_fcfs = round(sum(wt_fcfs) / 4.0, 2)

    # SJF (non-preemptive, arrival=0)
    wt_sjf, t = [], 0
    for b in sorted(bursts):
        wt_sjf.append(t)
        t += b
    avg_sjf = round(sum(wt_sjf) / 4.0, 2)

    # Round Robin
    rem = list(bursts)
    finish = [0] * 4
    t = 0
    while any(r > 0 for r in rem):
        for i in range(4):
            if rem[i] > 0:
                step = min(quantum, rem[i])
                rem[i] -= step
                t += step
                if rem[i] == 0:
                    finish[i] = t
    avg_rr = round(sum(finish[i] - bursts[i] for i in range(4)) / 4.0, 2)

    anomalies = []
    if quantum == 1:
        anomalies.append("Very small time quantum increases context-switch overhead in real OS kernels.")

    return {
        "outputs": {
            "fcfs_avg_wait_ms": avg_fcfs,
            "sjf_avg_wait_ms": avg_sjf,
            "rr_avg_wait_ms": avg_rr,
            "best_algorithm": "SJF" if avg_sjf <= avg_rr else "Round Robin",
        },
        "anomalies": anomalies,
        "plot_data": {
            "chart_type": "bar_chart",
            "title": "Average Waiting Time (ms) — Lower is Better",
            "labels": ["FCFS", "SJF", f"RR (q={quantum})"],
            "values": [avg_fcfs, avg_sjf, avg_rr],
            "y_max": max(avg_fcfs, avg_sjf, avg_rr, 1) * 1.25,
        },
    }


def solve_network_leaky_bucket(inputs: dict) -> dict:
    """Leaky bucket congestion control simulator."""
    in_rate = float(inputs.get("incoming_rate_mbps", 10.0))
    out_rate = float(inputs.get("output_rate_mbps", 6.0))
    bucket_cap = float(inputs.get("bucket_size_mb", 20.0))
    duration = float(inputs.get("duration_s", 6.0))

    levels, xs = [], []
    level = 0.0
    dropped = 0.0
    steps = 30
    dt = duration / steps
    for i in range(steps + 1):
        xs.append(round(i * dt, 2))
        if i > 0:
            level += in_rate * dt
            if level > bucket_cap:
                dropped += level - bucket_cap
                level = bucket_cap
            level = max(0.0, level - out_rate * dt)
        levels.append(round(level, 2))

    anomalies = []
    if dropped > 0:
        anomalies.append(f"Buffer overflow! {round(dropped, 2)} Mb dropped — increase output rate or bucket size.")

    return {
        "outputs": {
            "final_buffer_mb": round(level, 2),
            "total_dropped_mb": round(dropped, 2),
            "congestion_status": "Overflow / Dropping" if dropped > 0 else "Stable Flow",
        },
        "anomalies": anomalies,
        "plot_data": {
            "chart_type": "generic_curve",
            "title": "Leaky Bucket Queue Level (Mb vs Time s)",
            "x_label": "Time (s)",
            "y_label": "Buffer (Mb)",
            "x": xs,
            "y": levels,
            "y_min": 0,
            "y_max": max(bucket_cap * 1.15, 1),
            "marker_x": xs[-1],
            "marker_y": levels[-1],
        },
    }


def solve_crypto_rsa(inputs: dict) -> dict:
    """Small-prime RSA & Caesar shift interactive encryption lab."""
    msg_num = int(float(inputs.get("plaintext_num", 7)))
    shift = int(float(inputs.get("caesar_shift", 3)))
    # Classic small primes for educational display: p=5, q=11 -> n=55, phi=40
    p, q = 5, 11
    n = p * q
    phi = (p - 1) * (q - 1)
    e = 3
    d = pow(e, -1, phi)

    cipher_rsa = pow(msg_num % n, e, n)
    decrypted_rsa = pow(cipher_rsa, d, n)

    sample = "SIMUWEB"
    caesar = "".join(chr((ord(c) - 65 + shift) % 26 + 65) for c in sample)

    anomalies = []
    if msg_num >= n:
        anomalies.append(f"Plaintext M={msg_num} ≥ n={n}; modular wrap-around occurred.")

    return {
        "outputs": {
            "rsa_modulus_n": n,
            "rsa_cipher": cipher_rsa,
            "rsa_decrypted": decrypted_rsa,
            "caesar_SIMUWEB": caesar,
        },
        "anomalies": anomalies,
        "plot_data": {
            "chart_type": "bar_chart",
            "title": "RSA Transform Values (p=5, q=11, e=3, d=27)",
            "labels": ["Plaintext M", "Cipher C", "Decrypted M'"],
            "values": [msg_num, cipher_rsa, decrypted_rsa],
            "y_max": max(n, msg_num, 1) * 1.1,
        },
    }


def solve_ml_gradient_descent(inputs: dict) -> dict:
    """1D Gradient Descent loss curve on f(w) = (w - 3)^2."""
    lr = float(inputs.get("learning_rate", 0.15))
    iters = max(1, int(float(inputs.get("iterations", 15))))
    w = float(inputs.get("start_w", -4.0))

    target = 3.0
    xs, losses = [], []
    for i in range(iters + 1):
        loss = (w - target) ** 2
        xs.append(i)
        losses.append(round(min(loss, 200.0), 3))
        grad = 2.0 * (w - target)
        w = w - lr * grad

    anomalies = []
    if lr >= 1.0:
        anomalies.append("Learning rate ≥ 1.0 causes oscillation or divergence!")
    elif losses[-1] > 1.0:
        anomalies.append("Model hasn't converged yet — increase iterations or learning rate slightly.")

    return {
        "outputs": {
            "final_weight_w": round(w, 3),
            "final_loss": losses[-1],
            "converged": "Yes" if losses[-1] < 0.05 else "Not Yet",
        },
        "anomalies": anomalies,
        "plot_data": {
            "chart_type": "generic_curve",
            "title": "Gradient Descent Training Loss vs Iteration",
            "x_label": "Iteration",
            "y_label": "MSE Loss",
            "x": xs,
            "y": losses,
            "y_min": 0,
            "y_max": max(max(losses), 1),
            "marker_x": xs[-1],
            "marker_y": losses[-1],
        },
    }


def solve_am_modulation(inputs: dict) -> dict:
    """Amplitude Modulation (AM) waveform & modulation index."""
    am = float(inputs.get("message_amp", 0.8))
    ac = float(inputs.get("carrier_amp", 1.0))
    fm = float(inputs.get("message_freq_hz", 2.0))
    fc = float(inputs.get("carrier_freq_hz", 20.0))

    mu = round(am / max(ac, 0.01), 2)
    eff = round((mu ** 2) / (2.0 + mu ** 2) * 100.0, 1)
    anomalies = []
    if mu > 1.0:
        anomalies.append(f"Over-modulation! μ = {mu} > 1.0 causes envelope distortion.")

    xs = [round(i / 120.0, 3) for i in range(121)]
    y_am = [round(ac * (1 + mu * math.sin(2 * math.pi * fm * t)) * math.sin(2 * math.pi * fc * t), 3) for t in xs]
    y_env = [round(ac * (1 + mu * math.sin(2 * math.pi * fm * t)), 3) for t in xs]

    return {
        "outputs": {
            "modulation_index_mu": mu,
            "efficiency_pct": eff,
            "status": "Over-Modulated" if mu > 1.0 else ("Critical (100%)" if abs(mu - 1.0) < 0.05 else "Under-Modulated"),
        },
        "anomalies": anomalies,
        "plot_data": {
            "chart_type": "dual_wave",
            "title": "AM Wave & Upper Envelope",
            "x": xs,
            "y1": y_am,
            "y2": y_env,
            "y1_label": "AM Signal",
            "y2_label": "Envelope",
        },
    }


def solve_555_astable(inputs: dict) -> dict:
    """IC 555 Astable Multivibrator frequency & duty cycle."""
    r1_k = float(inputs.get("r1_kohm", 10.0))
    r2_k = float(inputs.get("r2_kohm", 10.0))
    c_uf = float(inputs.get("c_uf", 10.0))

    r1 = r1_k * 1000.0
    r2 = r2_k * 1000.0
    c = c_uf * 1e-6

    freq = 1.44 / max((r1 + 2.0 * r2) * c, 1e-9)
    duty = ((r1 + r2) / max(r1 + 2.0 * r2, 1e-9)) * 100.0
    period_ms = (1.0 / max(freq, 1e-6)) * 1000.0

    xs = [round(i * 2.0 / 120.0, 3) for i in range(121)]
    ys = [5.0 if ((x % 1.0) < (duty / 100.0)) else 0.0 for x in xs]

    return {
        "outputs": {
            "frequency_hz": round(freq, 2),
            "duty_cycle_pct": round(duty, 1),
            "period_ms": round(period_ms, 2),
        },
        "anomalies": [],
        "plot_data": {
            "chart_type": "generic_curve",
            "title": "555 Timer Square-Wave Output (2 Cycles)",
            "x_label": "Cycle",
            "y_label": "Vout (V)",
            "x": xs,
            "y": ys,
            "y_min": -0.5,
            "y_max": 5.5,
        },
    }


def solve_dc_motor_speed(inputs: dict) -> dict:
    """DC Shunt Motor back-EMF, speed & efficiency curve."""
    v_supply = float(inputs.get("supply_voltage_v", 220.0))
    ra = float(inputs.get("armature_res_ohm", 1.0))
    ia = float(inputs.get("armature_current_a", 15.0))
    k_phi = float(inputs.get("flux_factor", 1.0))

    eb = max(0.0, v_supply - ia * ra)
    speed_rpm = (eb / max(k_phi, 0.1)) * 6.5
    p_in = v_supply * ia
    p_mech = eb * ia
    eff = (p_mech / max(p_in, 1e-6)) * 100.0

    anomalies = []
    if ia * ra >= v_supply * 0.5:
        anomalies.append("Excessive armature voltage drop — motor approaching stall torque!")

    xs = [round(i * 50.0 / 25.0, 1) for i in range(26)]
    ys = [round(max(0.0, (v_supply - x * ra) / max(k_phi, 0.1) * 6.5), 1) for x in xs]

    return {
        "outputs": {
            "back_emf_v": round(eb, 2),
            "speed_rpm": round(speed_rpm, 1),
            "efficiency_pct": round(eff, 1),
        },
        "anomalies": anomalies,
        "plot_data": {
            "chart_type": "generic_curve",
            "title": "DC Shunt Motor Speed (RPM) vs Armature Current (A)",
            "x_label": "Armature Current (A)",
            "y_label": "Speed (RPM)",
            "x": xs,
            "y": ys,
            "y_min": 0,
            "y_max": max(max(ys), 100) * 1.1,
            "marker_x": ia,
            "marker_y": round(speed_rpm, 1),
        },
    }


def solve_algorithm_complexity(inputs: dict) -> dict:
    """Compare O(log n), O(n), O(n log n), and O(n^2) operation counts."""
    n = max(2, int(float(inputs.get("input_size_n", 16))))

    ops_log = round(math.log2(n), 1)
    ops_n = n
    ops_nlogn = round(n * math.log2(n), 1)
    ops_n2 = n * n

    return {
        "outputs": {
            "binary_search_ops": ops_log,
            "linear_search_ops": ops_n,
            "merge_sort_ops": ops_nlogn,
            "bubble_sort_ops": ops_n2,
        },
        "anomalies": ["O(n²) grows rapidly — prefer Merge/Quick Sort for large n!"] if n >= 32 else [],
        "plot_data": {
            "chart_type": "bar_chart",
            "title": f"Estimated Operations for n = {n}",
            "labels": ["O(log n)", "O(n)", "O(n log n)", "O(n²)"],
            "values": [ops_log, ops_n, ops_nlogn, ops_n2],
            "y_max": max(ops_n2, 10) * 1.15,
        },
    }


def solve_hybrid_sandbox(inputs: dict) -> dict:
    """Zero-budget interactive parameter sandbox for hybrid/AI-practice labs."""
    load = float(inputs.get("workload_pct", 50.0))
    scale = float(inputs.get("scale_factor", 2.0))
    latency = round(12.0 + (load ** 1.35) / max(scale, 0.5), 1)
    throughput = round(min(1000.0, scale * load * 1.8), 1)

    xs = [i * 5 for i in range(21)]
    ys = [round(12.0 + (x ** 1.35) / max(scale, 0.5), 1) for x in xs]

    return {
        "outputs": {
            "simulated_latency_ms": latency,
            "throughput_ops_s": throughput,
            "health": "Overloaded" if latency > 180 else "Healthy",
        },
        "anomalies": ["High latency under current load — increase scale factor or ask the AI Tutor!"] if latency > 180 else [],
        "plot_data": {
            "chart_type": "generic_curve",
            "title": "Simulated Performance Curve (Latency vs Workload %)",
            "x_label": "Workload (%)",
            "y_label": "Latency (ms)",
            "x": xs,
            "y": ys,
            "y_min": 0,
            "y_max": max(max(ys), 50) * 1.1,
            "marker_x": load,
            "marker_y": latency,
        },
    }
