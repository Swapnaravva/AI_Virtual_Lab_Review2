"""Additional pure-Python ($0 budget) deterministic solvers for multi-experiment labs."""

import math


def solve_diffie_hellman(inputs: dict) -> dict:
    """Diffie-Hellman Key Exchange with public prime p=23, base g=5."""
    p = 23
    g = 5
    a = int(float(inputs.get("alice_private_a", 6)))
    b = int(float(inputs.get("bob_private_b", 15)))

    pub_a = pow(g, a, p)
    pub_b = pow(g, b, p)
    secret_a = pow(pub_b, a, p)
    secret_b = pow(pub_a, b, p)

    return {
        "outputs": {
            "alice_public_A": pub_a,
            "bob_public_B": pub_b,
            "alice_secret_K": secret_a,
            "bob_secret_K": secret_b,
            "match": "YES" if secret_a == secret_b else "NO",
        },
        "anomalies": [] if secret_a == secret_b else ["Shared secrets mismatch!"],
        "plot_data": {
            "chart_type": "bar_chart",
            "title": f"Diffie-Hellman Exchange (p={p}, g={g})",
            "labels": ["Alice Pub A", "Bob Pub B", "Alice Key", "Bob Key"],
            "values": [pub_a, pub_b, secret_a, secret_b],
            "y_max": p + 2,
        },
    }


def solve_opamp_gain(inputs: dict) -> dict:
    """Inverting / Non-inverting Op-Amp voltage gain with rail saturation."""
    vin = float(inputs.get("input_voltage_v", 1.0))
    r1_k = float(inputs.get("r1_kohm", 10.0))
    rf_k = float(inputs.get("rf_kohm", 50.0))
    rail = float(inputs.get("supply_rail_v", 12.0))

    gain = 1.0 + (rf_k / max(r1_k, 0.5))
    raw_vout = vin * gain
    vout = max(-rail, min(rail, raw_vout))
    clipped = abs(raw_vout) > rail

    anomalies = []
    if clipped:
        anomalies.append(f"Saturation! Ideal Vout ({round(raw_vout, 2)} V) exceeds ±{rail} V supply rail.")

    xs = [round(i * 2.0 / 40.0, 2) for i in range(41)]
    ys = [round(max(-rail, min(rail, x * gain)), 2) for x in xs]

    return {
        "outputs": {
            "voltage_gain_Av": round(gain, 2),
            "ideal_vout_v": round(raw_vout, 2),
            "actual_vout_v": round(vout, 2),
            "clipped": "Yes (Saturated)" if clipped else "No (Linear)",
        },
        "anomalies": anomalies,
        "plot_data": {
            "chart_type": "generic_curve",
            "title": "Non-Inverting Op-Amp Transfer Curve (Vout vs Vin)",
            "x_label": "Vin (V)",
            "y_label": "Vout (V)",
            "x": xs,
            "y": ys,
            "y_min": 0,
            "y_max": rail * 1.15,
            "marker_x": vin,
            "marker_y": round(vout, 2),
        },
    }


def solve_active_filter(inputs: dict) -> dict:
    """First-order RC Low-Pass Active Filter Bode magnitude response."""
    r_k = float(inputs.get("res_kohm", 10.0))
    c_nf = float(inputs.get("cap_nf", 15.9))
    freq_hz = float(inputs.get("test_freq_hz", 1000.0))

    r = r_k * 1000.0
    c = c_nf * 1e-9
    fc = 1.0 / (2.0 * math.pi * max(r * c, 1e-12))

    def gain_db(f):
        mag = 1.0 / math.sqrt(1.0 + (f / max(fc, 1e-6)) ** 2)
        return 20.0 * math.log10(max(mag, 1e-6))

    cur_db = round(gain_db(freq_hz), 2)
    xs = [round(10 ** (1.5 + i * 3.0 / 50.0), 1) for i in range(51)]
    ys = [round(gain_db(x), 2) for x in xs]
    log_xs = [round(math.log10(x), 2) for x in xs]

    return {
        "outputs": {
            "cutoff_freq_hz": round(fc, 1),
            "gain_at_test_db": cur_db,
            "band": "Passband" if freq_hz <= fc else "Stopband (Attenuated)",
        },
        "anomalies": ["Test frequency is well into stopband (> 5× fc)."] if freq_hz > fc * 5 else [],
        "plot_data": {
            "chart_type": "generic_curve",
            "title": "Low-Pass Filter Magnitude Response (dB vs log₁₀ f)",
            "x_label": "log₁₀(Frequency Hz)",
            "y_label": "Gain (dB)",
            "x": log_xs,
            "y": ys,
            "y_min": -30,
            "y_max": 2,
            "marker_x": round(math.log10(max(freq_hz, 1.0)), 2),
            "marker_y": cur_db,
            "guide_x": round(math.log10(max(fc, 1.0)), 2),
            "guide_label": f"fc ≈ {round(fc)} Hz",
        },
    }


def solve_fm_modulation(inputs: dict) -> dict:
    """Frequency Modulation (FM) wave & Carson's rule bandwidth."""
    delta_f = float(inputs.get("freq_dev_hz", 5.0))
    fm = float(inputs.get("message_freq_hz", 2.0))
    fc = float(inputs.get("carrier_freq_hz", 16.0))

    beta = round(delta_f / max(fm, 0.1), 2)
    bw_carson = round(2.0 * (delta_f + fm), 2)

    xs = [round(i / 120.0, 3) for i in range(121)]
    y_fm = [round(math.cos(2 * math.pi * fc * t + beta * math.sin(2 * math.pi * fm * t)), 3) for t in xs]
    y_msg = [round(math.sin(2 * math.pi * fm * t), 3) for t in xs]

    return {
        "outputs": {
            "modulation_index_beta": beta,
            "carson_bandwidth_hz": bw_carson,
            "regime": "Narrowband FM" if beta < 1.0 else "Wideband FM",
        },
        "anomalies": [],
        "plot_data": {
            "chart_type": "dual_wave",
            "title": "FM Carrier & Message Signal",
            "x": xs,
            "y1": y_fm,
            "y2": y_msg,
            "y1_label": "FM Wave",
            "y2_label": "Message",
        },
    }


def solve_kmeans_elbow(inputs: dict) -> dict:
    """K-Means Elbow Method WCSS (inertia) vs number of clusters K."""
    k = max(1, min(10, int(float(inputs.get("clusters_k", 3)))))
    noise = float(inputs.get("data_spread", 1.0))

    def wcss(ki):
        base = 120.0 / (ki ** 1.35) + (18.0 if ki < 3 else 0.0)
        return round(base * noise, 2)

    xs = list(range(1, 11))
    ys = [wcss(x) for x in xs]
    cur_inertia = wcss(k)

    anomalies = []
    if k > 6:
        anomalies.append("Possible overfitting: adding clusters past the elbow (K ≈ 3–4) yields diminishing returns.")

    return {
        "outputs": {
            "selected_k": k,
            "inertia_wcss": cur_inertia,
            "elbow_hint": "Optimal Zone (K=3–4)" if 3 <= k <= 4 else ("Under-segmented" if k < 3 else "Over-segmented"),
        },
        "anomalies": anomalies,
        "plot_data": {
            "chart_type": "generic_curve",
            "title": "K-Means Elbow Plot (WCSS Inertia vs K)",
            "x_label": "Clusters (K)",
            "y_label": "WCSS",
            "x": xs,
            "y": ys,
            "y_min": 0,
            "y_max": max(ys) * 1.1,
            "marker_x": k,
            "marker_y": cur_inertia,
            "guide_x": 3,
            "guide_label": "Elbow K=3",
        },
    }


def solve_crc_error(inputs: dict) -> dict:
    """CRC-like polynomial framing overhead & detection simulation."""
    data_bits = max(4, int(float(inputs.get("data_bits", 16))))
    poly_deg = int(float(inputs.get("crc_degree", 16)))  # 12, 16, etc.
    ber_pct = float(inputs.get("error_rate_pct", 5.0))

    total_bits = data_bits + poly_deg
    efficiency = round((data_bits / total_bits) * 100.0, 1)
    # Probability a random frame has at least one bit error
    p_err = 1.0 - ((1.0 - ber_pct / 100.0) ** total_bits)
    p_err_pct = round(p_err * 100.0, 1)

    return {
        "outputs": {
            "frame_size_bits": total_bits,
            "crc_redundancy_bits": poly_deg,
            "link_efficiency_pct": efficiency,
            "frame_error_prob_pct": p_err_pct,
        },
        "anomalies": ["High frame error probability — reduce payload size or improve channel SNR."] if p_err_pct > 50 else [],
        "plot_data": {
            "chart_type": "bar_chart",
            "title": f"CRC-{poly_deg} Frame Breakdown ({total_bits} total bits)",
            "labels": ["Data Bits", "CRC Bits", "Eff. %", "Err Prob %"],
            "values": [data_bits, poly_deg, efficiency, p_err_pct],
            "y_max": max(total_bits, 100) * 1.1,
        },
    }


def solve_dijkstra_hops(inputs: dict) -> dict:
    """Shortest path cost comparison across a 5-node sample subnet graph."""
    link_ab = float(inputs.get("link_weight_ab", 4.0))
    link_bc = float(inputs.get("link_weight_bc", 5.0))
    link_ad = float(inputs.get("link_weight_ad", 2.0))
    link_dc = float(inputs.get("link_weight_dc", 8.0))

    path_abc = round(link_ab + link_bc, 1)
    path_adc = round(link_ad + link_dc, 1)
    best = min(path_abc, path_adc)
    route = "A → B → C" if path_abc <= path_adc else "A → D → C"

    return {
        "outputs": {
            "cost_A_B_C": path_abc,
            "cost_A_D_C": path_adc,
            "shortest_cost": best,
            "chosen_route": route,
        },
        "anomalies": [],
        "plot_data": {
            "chart_type": "bar_chart",
            "title": "Dijkstra Route Cost Comparison (Node A to C)",
            "labels": ["A→B→C", "A→D→C", "Optimal"],
            "values": [path_abc, path_adc, best],
            "y_max": max(path_abc, path_adc, 1) * 1.25,
        },
    }


def solve_normal_stats(inputs: dict) -> dict:
    """Gaussian distribution curve (Mean, Std Dev) for Data Science / Visualization labs."""
    mu = float(inputs.get("mean_mu", 50.0))
    sigma = max(1.0, float(inputs.get("std_dev", 10.0)))
    x_probe = float(inputs.get("probe_x", 60.0))

    def pdf(x):
        return (1.0 / (sigma * math.sqrt(2 * math.pi))) * math.exp(-0.5 * ((x - mu) / sigma) ** 2)

    xs = [round(i * 100.0 / 60.0, 1) for i in range(61)]
    ys = [round(pdf(x), 4) for x in xs]
    z_score = round((x_probe - mu) / sigma, 2)

    anomalies = []
    if abs(z_score) >= 2.0:
        anomalies.append(f"Probe x={x_probe} is an outlier (|z| = {abs(z_score)} ≥ 2.0 standard deviations).")

    return {
        "outputs": {
            "mean_mu": mu,
            "variance": round(sigma ** 2, 1),
            "z_score": z_score,
        },
        "anomalies": anomalies,
        "plot_data": {
            "chart_type": "generic_curve",
            "title": f"Normal Distribution (μ={mu}, σ={sigma})",
            "x_label": "Value (x)",
            "y_label": "Density",
            "x": xs,
            "y": ys,
            "y_min": 0,
            "y_max": max(ys) * 1.2,
            "marker_x": x_probe,
            "marker_y": round(pdf(x_probe), 4),
            "guide_x": mu,
            "guide_label": f"μ={mu}",
        },
    }
