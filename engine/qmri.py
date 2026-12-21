"""Quantitative MRI parameter mapping: VFA T1 map and multi-echo T2 map (pure NumPy)."""

import numpy as np

try:
    from .signal import gradient_echo_signal, spin_echo_signal
except ImportError:
    from signal import gradient_echo_signal, spin_echo_signal

QMRI_MODES = ("t1_map", "t2_map")


def simulate_t1_map(
    labels: np.ndarray,
    tissues: dict[int, dict],
    TR: float = 20.0,
    fa1: float = 5.0,
    fa2: float = 25.0,
    noise_level: float = 0.0,
    seed: int | None = None,
) -> np.ndarray:
    """Estimate voxel-wise T1 (ms) via two-flip-angle VFA linearisation (Fram method)."""
    s1 = np.zeros(labels.shape, dtype=np.float64)
    s2 = np.zeros(labels.shape, dtype=np.float64)

    for label_id, props in tissues.items():
        pd = float(props["PD"])
        if pd == 0.0:
            continue
        t1 = float(props["T1"])
        t2s = float(props["T2_star"])
        mask = labels == label_id
        s1[mask] = gradient_echo_signal(t1, t2s, pd, TR, 2.0, fa1)
        s2[mask] = gradient_echo_signal(t1, t2s, pd, TR, 2.0, fa2)

    if noise_level > 0.0:
        rng = np.random.default_rng(seed)
        sigma = (noise_level / 100.0) * 0.008
        s1 = np.maximum(1e-6, s1 + rng.normal(0.0, sigma, s1.shape))
        s2 = np.maximum(1e-6, s2 + rng.normal(0.0, sigma, s2.shape))

    a1, a2 = np.radians(fa1), np.radians(fa2)
    x1, y1 = s1 / np.tan(a1), s1 / np.sin(a1)
    x2, y2 = s2 / np.tan(a2), s2 / np.sin(a2)

    dx = x2 - x1
    safe_dx = np.where(np.abs(dx) > 1e-12, dx, 1.0)
    e1 = np.where(np.abs(dx) > 1e-12, (y2 - y1) / safe_dx, 0.0)
    valid = (labels > 0) & (e1 > 1e-4) & (e1 < 0.9999)
    t1_map = np.zeros(labels.shape, dtype=np.float32)
    t1_map[valid] = np.clip(-TR / np.log(e1[valid]), 0.0, 5000.0).astype(np.float32)
    return t1_map


def simulate_t2_map(
    labels: np.ndarray,
    tissues: dict[int, dict],
    TR: float = 4000.0,
    noise_level: float = 0.0,
    seed: int | None = None,
) -> np.ndarray:
    """Estimate voxel-wise T2 (ms) via closed-form log-linear multi-echo SE fit."""
    tes = np.array([20.0, 60.0, 100.0, 140.0], dtype=np.float64)
    echoes = np.zeros((len(tes), *labels.shape), dtype=np.float64)

    for label_id, props in tissues.items():
        pd = float(props["PD"])
        if pd == 0.0:
            continue
        t1 = float(props["T1"])
        t2 = float(props["T2"])
        mask = labels == label_id
        for i, te in enumerate(tes):
            echoes[i][mask] = spin_echo_signal(t1, t2, pd, TR, float(te))

    if noise_level > 0.0:
        rng = np.random.default_rng(seed)
        sigma = (noise_level / 100.0) * 0.03
        echoes = np.maximum(1e-6, echoes + rng.normal(0.0, sigma, echoes.shape))

    fg = labels > 0
    t2_map = np.zeros(labels.shape, dtype=np.float32)
    log_y = np.log(np.maximum(echoes, 1e-12))
    te_c = tes - tes.mean()
    denom = float(np.sum(te_c * te_c))
    y_c = log_y - log_y.mean(axis=0, keepdims=True)
    slope = np.sum(te_c[:, None, None] * y_c, axis=0) / denom
    valid = fg & (slope < -1e-6)
    t2_map[valid] = np.clip(-1.0 / slope[valid], 0.0, 2500.0).astype(np.float32)
    return t2_map


def simulate_qmri(
    labels: np.ndarray,
    tissues: dict[int, dict],
    mode: str = "t1_map",
    noise_level: float = 0.0,
    seed: int | None = None,
) -> np.ndarray:
    """Dispatch quantitative MRI parameter map simulation."""
    if mode == "t2_map":
        return simulate_t2_map(labels, tissues, noise_level=noise_level, seed=seed)
    return simulate_t1_map(labels, tissues, noise_level=noise_level, seed=seed)


if __name__ == "__main__":
    try:
        from .phantom import create_brain_phantom
        from .tissues import get_tissues
    except ImportError:
        from phantom import create_brain_phantom
        from tissues import get_tissues

    phantom = create_brain_phantom()
    tissues = get_tissues("3T")
    t1m = simulate_qmri(phantom, tissues, "t1_map")
    t2m = simulate_qmri(phantom, tissues, "t2_map")
    for lbl, name in [(3, "WM"), (2, "GM"), (1, "CSF")]:
        t1_est, t1_ref = float(t1m[phantom == lbl].mean()), float(tissues[lbl]["T1"])
        t2_est, t2_ref = float(t2m[phantom == lbl].mean()), float(tissues[lbl]["T2"])
        print(f"{name}: T1={t1_est:.1f} (ref {t1_ref:.1f}), T2={t2_est:.1f} (ref {t2_ref:.1f})")
        assert abs(t1_est - t1_ref) / t1_ref < 0.01
        assert abs(t2_est - t2_ref) / t2_ref < 0.01
