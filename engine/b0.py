"""2D B0 off-resonance field map, GRE susceptibility dropout, and bSSFP banding."""

import numpy as np


def _gaussian_blur_2d(arr: np.ndarray, sigma: float = 4.0) -> np.ndarray:
    """Smooth a 2D array via FFT Gaussian low-pass (pure NumPy, no SciPy needed)."""
    h, w = arr.shape
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.fftfreq(w)[None, :]
    filt = np.exp(-2.0 * (np.pi * sigma) ** 2 * (fx * fx + fy * fy))
    return np.real(np.fft.ifft2(np.fft.fft2(arr) * filt)).astype(np.float32)


def generate_b0_map(
    labels: np.ndarray, field: str = "3T", strength: float = 1.0
) -> np.ndarray:
    """Generate a 2D off-resonance map in Hz (shim residual + air/bone + sinus)."""
    if strength <= 0.0:
        return np.zeros(labels.shape, dtype=np.float32)

    h, w = labels.shape
    b0_scale = (1.5 if field == "1.5T" else 3.0) / 3.0 * float(strength)
    y = np.linspace(-1.0, 1.0, h, dtype=np.float32)[:, None]
    x = np.linspace(-1.0, 1.0, w, dtype=np.float32)[None, :]

    shim = 90.0 * x + 55.0 * y + 45.0 * (x * x - y * y)
    air_bone = np.isin(labels, (0, 5, 13)).astype(np.float32)
    smooth = np.clip(_gaussian_blur_2d(air_bone, sigma=4.0), 0.0, 1.0)
    edge_field = smooth * (1.0 - smooth) * 4.0
    sinus = np.exp(-((x * x + (y + 0.42) ** 2) / (2.0 * 0.14 ** 2)))

    return (b0_scale * (shim + 120.0 * edge_field + 140.0 * sinus)).astype(np.float32)


def apply_susceptibility_dropout(
    image: np.ndarray, b0_hz: np.ndarray, TE: float
) -> np.ndarray:
    """Attenuate GRE signal where local B0 gradients cause intra-voxel dephasing."""
    gy, gx = np.gradient(b0_hz)
    grad = np.hypot(gx, gy)
    phi = grad * (float(TE) / 1000.0) * 6.0
    return (image * np.exp(-0.5 * (phi * phi))).astype(np.float32)


def apply_bssfp_banding(
    image: np.ndarray,
    b0_hz: np.ndarray,
    labels: np.ndarray,
    tissues: dict[int, dict],
    TR: float,
    null_width: float = 0.6,
) -> np.ndarray:
    """Apply bSSFP off-resonance banding nulls at Δf = ±1 / (2·TR)."""
    e2_map = np.zeros(labels.shape, dtype=np.float32)
    for label_id, props in tissues.items():
        t2 = max(float(props["T2"]), 1e-6)
        e2_map[labels == label_id] = float(np.exp(-float(TR) / t2))

    beta = 2.0 * np.pi * b0_hz * (float(TR) / 1000.0)
    phi = np.mod(beta, 2.0 * np.pi)
    d = np.abs(phi - np.pi)
    band = 1.0 - e2_map * np.exp(-((d / null_width) ** 2))
    return (image * band).astype(np.float32)


if __name__ == "__main__":
    try:
        from .phantom import create_brain_phantom
        from .signal import simulate_signal
        from .tissues import get_tissues
    except ImportError:
        from phantom import create_brain_phantom
        from signal import simulate_signal
        from tissues import get_tissues

    phantom = create_brain_phantom()
    b0_3t = generate_b0_map(phantom, "3T", 1.0)
    b0_15t = generate_b0_map(phantom, "1.5T", 1.0)
    ratio = float(np.ptp(b0_3t) / np.ptp(b0_15t))
    print(f"B0 range ratio 3T/1.5T: {ratio:.2f}")
    assert abs(ratio - 2.0) < 1e-4

    gre = simulate_signal(phantom, "GRE", "3T", 100.0, 30.0, FA=20.0)
    d10 = apply_susceptibility_dropout(gre, b0_3t, 10.0)
    d60 = apply_susceptibility_dropout(gre, b0_3t, 60.0)
    fg = phantom > 0
    print(f"GRE fg mean: clean={gre[fg].mean():.4f}, TE10={d10[fg].mean():.4f}, TE60={d60[fg].mean():.4f}")
    assert d60[fg].mean() < d10[fg].mean() < gre[fg].mean()

    tissues = get_tissues("3T")
    bssfp = simulate_signal(phantom, "BSSFP", "3T", 10.0, 5.0, FA=45.0, tissues=tissues)
    banded = apply_bssfp_banding(bssfp, b0_3t * 1.5, phantom, tissues, 10.0)
    csf = phantom == 1
    print(f"bSSFP CSF: clean={bssfp[csf].mean():.4f}, banded_mean={banded[csf].mean():.4f}, min={banded[csf].min():.4f}")
    assert banded[csf].mean() < bssfp[csf].mean() and banded[csf].min() < 0.05
