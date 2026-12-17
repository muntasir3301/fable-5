"""MRI signal equations (SE, FSE/EPG, GRE, bSSFP, IR, and DWI)."""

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


def balanced_ssfp_signal(
    T1: float, T2: float, PD: float, TR: float, TE: float, FA: float
) -> float:
    """On-resonance balanced SSFP (TrueFISP / FIESTA) steady-state signal."""
    a = np.radians(FA)
    e1 = np.exp(-TR / max(T1, 1e-6))
    e2 = np.exp(-TR / max(T2, 1e-6))
    denom = 1.0 - (e1 - e2) * np.cos(a) - e1 * e2
    if abs(denom) < 1e-9:
        return 0.0
    return float(PD * np.sin(a) * (1.0 - e1) / denom * np.exp(-TE / max(T2, 1e-6)))


def fse_signal(
    T1: float,
    T2: float,
    PD: float,
    TR: float,
    TE: float,
    etl: int = 16,
    esp: float = 10.0,
    refocus_deg: float = 150.0,
) -> float:
    """Fast Spin Echo signal via CPMG Extended Phase Graph (EPG)."""
    if PD == 0.0:
        return 0.0

    esp = max(1.0, float(esp))
    n_echoes = max(1, int(etl), int(np.ceil(TE / esp)))
    a = np.radians(refocus_deg)
    ca2, sa2 = np.cos(a / 2.0) ** 2, np.sin(a / 2.0) ** 2
    ca, sa = np.cos(a), np.sin(a)

    tau = esp / 2.0
    t1 = max(float(T1), 1e-6)
    t2 = max(float(T2), 1e-6)
    e1, e2 = np.exp(-tau / t1), np.exp(-tau / t2)
    m0 = float(PD) * (1.0 - np.exp(-TR / t1))
    dz = m0 * (1.0 - e1)

    fp = np.zeros(n_echoes + 2, dtype=complex)
    z = np.zeros(n_echoes + 2, dtype=float)
    fp[0] = -m0

    signals = np.zeros(n_echoes, dtype=float)
    for i in range(n_echoes):
        fp *= e2
        z *= e1
        z[0] += dz

        fp1 = complex(fp[1])
        fp[1:] = fp[:-1].copy()
        fp[0] = np.conj(fp1)

        fp_new = ca2 * fp + sa2 * np.conj(fp) - 1j * sa * z
        z = sa * np.imag(fp) + ca * z
        fp = fp_new

        fp1 = complex(fp[1])
        fp[1:] = fp[:-1].copy()
        fp[0] = np.conj(fp1)

        fp *= e2
        z *= e1
        z[0] += dz
        signals[i] = abs(fp[0])

    echo_idx = max(0, min(n_echoes - 1, int(round(TE / esp)) - 1))
    return float(signals[echo_idx])


def diffusion_signal(
    T1: float, T2: float, PD: float, ADC: float, TR: float, TE: float, bval: float
) -> float:
    """Mono-exponential diffusion-weighted Spin Echo signal: S0 * exp(-b * ADC)."""
    s0 = spin_echo_signal(T1, T2, PD, TR, TE)
    return float(s0 * np.exp(-bval * ADC * 1e-3))


def simulate_signal(
    labels: np.ndarray,
    sequence: str = "SE",
    field: str = "3T",
    TR: float = 500.0,
    TE: float = 15.0,
    FA: float = 30.0,
    TI: float = 2550.0,
    etl: int = 16,
    bval: float = 1000.0,
    dwi_mode: str = "dwi",
    tissues: dict | None = None,
) -> np.ndarray:
    """Compute MRI signal for each pixel in a tissue label map."""
    tissue_map = tissues if tissues is not None else get_tissues(field)
    image = np.zeros(labels.shape, dtype=np.float32)

    for label_id, props in tissue_map.items():
        if props["PD"] == 0.0:
            continue
        t1 = float(props["T1"])
        t2 = float(props["T2"])
        t2_star = float(props["T2_star"])
        pd = float(props["PD"])
        adc = float(props.get("ADC", 0.0))

        if sequence == "GRE":
            sig = gradient_echo_signal(t1, t2_star, pd, TR, TE, FA)
        elif sequence == "IR":
            sig = inversion_recovery_signal(t1, t2, pd, TR, TE, TI)
        elif sequence == "FSE":
            sig = fse_signal(t1, t2, pd, TR, TE, etl=etl)
        elif sequence == "BSSFP":
            sig = balanced_ssfp_signal(t1, t2, pd, TR, TE, FA)
        elif sequence == "DWI":
            sig = adc if dwi_mode == "adc" else diffusion_signal(t1, t2, pd, adc, TR, TE, bval)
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
        ("T1w SE", "SE", 500.0, 15.0, 90.0, 0.0, 16, 1000.0, "dwi"),
        ("T2w SE", "SE", 4000.0, 100.0, 90.0, 0.0, 16, 1000.0, "dwi"),
        ("FSE T2", "FSE", 4000.0, 100.0, 90.0, 0.0, 16, 1000.0, "dwi"),
        ("GRE", "GRE", 100.0, 15.0, 20.0, 0.0, 16, 1000.0, "dwi"),
        ("bSSFP", "BSSFP", 10.0, 5.0, 45.0, 0.0, 16, 1000.0, "dwi"),
        ("FLAIR", "IR", 9000.0, 100.0, 90.0, 2550.0, 16, 1000.0, "dwi"),
        ("DWI", "DWI", 6000.0, 80.0, 90.0, 0.0, 16, 1000.0, "dwi"),
        ("ADC", "DWI", 6000.0, 80.0, 90.0, 0.0, 16, 1000.0, "adc"),
    ]
    for name, seq, tr, te, fa, ti, etl, bval, mode in cases:
        img = simulate_signal(phantom, seq, "3T", tr, te, fa, ti, etl, bval, mode)
        print(
            f"{name:7s}: WM={img[phantom == 3].mean():.3f}, "
            f"GM={img[phantom == 2].mean():.3f}, "
            f"CSF={img[phantom == 1].mean():.3f}, "
            f"Fat={img[phantom == 4].mean():.3f}"
        )
