"""MRI scan time, tissue contrast, and relative SNR metrics."""

import numpy as np


def calculate_scan_time(
    TR: float,
    phase_encodes: int = 256,
    NEX: float = 1.0,
    etl: int = 1,
    accel: int = 1,
    pf_frac: float = 1.0,
) -> float:
    """Estimate scan time in seconds: (TR * (phase_encodes * pf / (etl * R)) * NEX) / 1000."""
    eff_pe = (phase_encodes * pf_frac) / max(1, etl * max(1, accel))
    return round((TR * eff_pe * NEX) / 1000.0, 1)


def calculate_metrics(
    signal_img: np.ndarray,
    labels: np.ndarray,
    TR: float,
    phase_encodes: int = 256,
    NEX: float = 1.0,
    etl: int = 1,
    accel: int = 1,
    g_factor: float = 1.0,
    pf_frac: float = 1.0,
) -> dict[str, float]:
    """Compute scan time, tissue contrast, and relative SNR from a simulated slice."""
    has_wm = bool(np.any(labels == 3))
    wm = float(signal_img[labels == 3].mean()) if has_wm else 0.0
    gm = float(signal_img[labels == 2].mean()) if np.any(labels == 2) else 0.0
    csf = float(signal_img[labels == 1].mean()) if np.any(labels == 1) else 0.0

    if has_wm:
        ref = wm
        contrast = abs(wm - gm)
    else:
        fg = signal_img[labels > 0]
        ref = float(fg.mean()) if fg.size > 0 else 0.0
        contrast = float(np.percentile(fg, 90) - np.percentile(fg, 10)) if fg.size > 0 else 0.0

    snr_scale = float(np.sqrt(max(1.0, NEX) * pf_frac)) / (
        max(1.0, g_factor) * float(np.sqrt(max(1, accel)))
    )

    return {
        "scan_time_sec": calculate_scan_time(TR, phase_encodes, NEX, etl, accel, pf_frac),
        "wm_gm_contrast": round(contrast, 3),
        "rel_snr": round(ref * snr_scale * 100.0, 1),
        "g_factor": round(float(g_factor), 2),
        "wm": round(wm, 3),
        "gm": round(gm, 3),
        "csf": round(csf, 3),
    }


if __name__ == "__main__":
    try:
        from .phantom import create_brain_phantom
        from .signal import simulate_signal
    except ImportError:
        from phantom import create_brain_phantom
        from signal import simulate_signal

    phantom = create_brain_phantom()
    for name, tr, te in [("T1w", 500.0, 15.0), ("T2w", 4000.0, 100.0)]:
        img = simulate_signal(phantom, "SE", "3T", tr, te)
        print(name, calculate_metrics(img, phantom, tr, phase_encodes=phantom.shape[0]))
