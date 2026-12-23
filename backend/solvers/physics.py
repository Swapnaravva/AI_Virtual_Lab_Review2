"""Deterministic solvers for Physics labs."""


def solve_thin_lens_optics(inputs: dict) -> dict:
    """Converging thin lens equation solver with ray-diagram geometry."""
    f = float(inputs.get("focal_length_cm", 15))
    do = float(inputs.get("object_dist_cm", 45))

    anomalies = []
    if abs(do - f) < 0.01:
        anomalies.append("Object is at the focal point: Image forms at infinity!")
        return {
            "outputs": {
                "image_dist_cm": "Infinity",
                "magnification": "Infinity",
                "image_type": "No finite image (parallel rays)",
            },
            "anomalies": anomalies,
            "plot_data": {
                "chart_type": "thin_lens",
                "focal_length_cm": f,
                "object_dist_cm": do,
                "image_dist_cm": None,
                "magnification": None,
            },
        }

    di = 1 / ((1 / f) - (1 / do))
    mag = -di / do
    image_type = "Real & Inverted" if di > 0 else "Virtual & Upright"

    if di < 0:
        anomalies.append("Object is inside the focal length: Image is virtual and upright.")

    return {
        "outputs": {
            "image_dist_cm": round(di, 2),
            "magnification": round(mag, 2),
            "image_type": image_type,
        },
        "anomalies": anomalies,
        "plot_data": {
            "chart_type": "thin_lens",
            "focal_length_cm": f,
            "object_dist_cm": do,
            "image_dist_cm": round(di, 2),
            "magnification": round(mag, 2),
        },
    }
