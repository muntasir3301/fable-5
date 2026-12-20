"""MRI scan time, tissue contrast, and relative SNR metrics."""

import numpy as np


def calculate_scan_time(
    TR: float, phase_encodes: int = 256, NEX: float = 1.0, etl: int = 1
) -> float:
    """Estimate scan time in seconds: (TR * (phase_encodes / etl) * NEX) / 1000."""
    return round((TR * (phase_encodes / max(1, etl)) * NEX) / 1000.0, 1)


def calculate_metrics(
    signal_img: np.ndarray,
    labels: np.ndarray,
    TR: float,
    phase_encodes: int = 256,
    NEX: float = 1.0,
    etl: int = 1,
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

    return {
        "scan_time_sec": calculate_scan_time(TR, phase_encodes, NEX, etl),
        "wm_gm_contrast": round(contrast, 3),
        "rel_snr": round(ref * float(np.sqrt(NEX)) * 100.0, 1),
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
