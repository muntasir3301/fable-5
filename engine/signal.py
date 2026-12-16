"""MRI signal equations (Spin Echo, Gradient Echo, Inversion Recovery)."""

import numpy as np

try:
    from .tissues import get_tissues
except ImportError:
    from tissues import get_tissues


def spin_echo_signal(T1: float, T2: float, PD: float, TR: float, TE: float) -> float:
    """Spin Echo signal intensity: PD * (1 - exp(-TR/T1)) * exp(-TE/T2)."""
    return float(PD * (1.0 - np.exp(-TR / T1)) * np.exp(-TE / T2))


def gradient_echo_signal(
    T1: float, T2_star: float, PD: float, TR: float, TE: float, FA: float
) -> float:
    """Spoiled Gradient Echo steady-state signal."""
    a = np.radians(FA)
    e1 = np.exp(-TR / T1)
    denom = 1.0 - np.cos(a) * e1
    if abs(denom) < 1e-12:
        return 0.0
    return float(PD * np.sin(a) * (1.0 - e1) / denom * np.exp(-TE / T2_star))


def inversion_recovery_signal(
    T1: float, T2: float, PD: float, TR: float, TE: float, TI: float
) -> float:
    """Inversion Recovery signal intensity."""
    return float(PD * abs(1.0 - 2.0 * np.exp(-TI / T1) + np.exp(-TR / T1)) * np.exp(-TE / T2))


def simulate_signal(
    labels: np.ndarray,
    sequence: str = "SE",
    field: str = "3T",
    TR: float = 500.0,
    TE: float = 15.0,
    FA: float = 30.0,
    TI: float = 2550.0,
) -> np.ndarray:
    """Compute MRI signal for each pixel in a tissue label map."""
    tissues = get_tissues(field)
    image = np.zeros(labels.shape, dtype=np.float32)

    for label_id, props in tissues.items():
        if props["PD"] == 0.0:
            continue
        t1 = float(props["T1"])
        t2 = float(props["T2"])
        t2_star = float(props["T2_star"])
        pd = float(props["PD"])

        if sequence == "GRE":
            sig = gradient_echo_signal(t1, t2_star, pd, TR, TE, FA)
        elif sequence == "IR":
            sig = inversion_recovery_signal(t1, t2, pd, TR, TE, TI)
        else:
            sig = spin_echo_signal(t1, t2, pd, TR, TE)

        image[labels == label_id] = sig

    return image


def simulate_spin_echo(
    labels: np.ndarray, field: str = "3T", TR: float = 500.0, TE: float = 15.0
) -> np.ndarray:
    """Spin Echo shortcut for backward compatibility."""
    return simulate_signal(labels, "SE", field, TR, TE)


if __name__ == "__main__":
    try:
        from .phantom import create_brain_phantom
    except ImportError:
        from phantom import create_brain_phantom

    phantom = create_brain_phantom()
    cases = [
        ("T1w SE", "SE", 500.0, 15.0, 90.0, 0.0),
        ("T2w SE", "SE", 4000.0, 100.0, 90.0, 0.0),
        ("GRE", "GRE", 100.0, 15.0, 20.0, 0.0),
        ("FLAIR", "IR", 9000.0, 100.0, 90.0, 2550.0),
        ("STIR", "IR", 4000.0, 40.0, 90.0, 255.0),
    ]
    for name, seq, tr, te, fa, ti in cases:
        img = simulate_signal(phantom, seq, "3T", tr, te, fa, ti)
        print(
            f"{name}: WM={img[phantom == 3].mean():.3f}, "
            f"GM={img[phantom == 2].mean():.3f}, "
            f"CSF={img[phantom == 1].mean():.3f}, "
            f"Fat={img[phantom == 4].mean():.3f}"
        )
