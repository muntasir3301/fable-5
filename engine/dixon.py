"""Two-point Dixon fat-water separation (in-phase, opposed-phase, water, fat, fat-fraction)."""

import numpy as np

try:
    from .signal import gradient_echo_signal
except ImportError:
    from signal import gradient_echo_signal

DIXON_MODES = ("water", "fat", "in_phase", "opposed_phase", "fat_fraction")
FAT_FRACTIONS: dict[int, float] = {
    4: 1.0,    # Fat / Scalp
    14: 0.65,  # Bone Marrow
    7: 0.08,   # Liver
}


def simulate_dixon(
    labels: np.ndarray,
    tissues: dict[int, dict],
    TR: float = 100.0,
    TE: float = 4.6,
    FA: float = 30.0,
    mode: str = "water",
) -> np.ndarray:
    """Compute a two-point Dixon image from per-tissue GRE water/fat fractions."""
    water = np.zeros(labels.shape, dtype=np.float32)
    fat = np.zeros(labels.shape, dtype=np.float32)

    for label_id, props in tissues.items():
        pd = float(props["PD"])
        if pd == 0.0:
            continue
        sig = gradient_echo_signal(
            float(props["T1"]), float(props["T2_star"]), pd, TR, TE, FA
        )
        f = FAT_FRACTIONS.get(label_id, 0.0)
        mask = labels == label_id
        water[mask] = sig * (1.0 - f)
        fat[mask] = sig * f

    if mode == "water":
        return water
    if mode == "fat":
        return fat

    # Blend 1-pixel fat-water borders so opposed-phase shows the dark India-ink rim.
    has_fat = fat > 0.0
    has_water = water > 0.0
    adj_fat = (
        np.roll(has_fat, 1, axis=0)
        | np.roll(has_fat, -1, axis=0)
        | np.roll(has_fat, 1, axis=1)
        | np.roll(has_fat, -1, axis=1)
    )
    adj_water = (
        np.roll(has_water, 1, axis=0)
        | np.roll(has_water, -1, axis=0)
        | np.roll(has_water, 1, axis=1)
        | np.roll(has_water, -1, axis=1)
    )
    edge = (has_fat & adj_water) | (has_water & adj_fat)
    if np.any(edge):
        w_avg = 0.25 * (
            np.roll(water, 1, axis=0)
            + np.roll(water, -1, axis=0)
            + np.roll(water, 1, axis=1)
            + np.roll(water, -1, axis=1)
        )
        f_avg = 0.25 * (
            np.roll(fat, 1, axis=0)
            + np.roll(fat, -1, axis=0)
            + np.roll(fat, 1, axis=1)
            + np.roll(fat, -1, axis=1)
        )
        water = np.where(edge, 0.5 * (water + w_avg), water)
        fat = np.where(edge, 0.5 * (fat + f_avg), fat)

    if mode == "opposed_phase":
        return np.abs(water - fat).astype(np.float32)
    if mode == "fat_fraction":
        total = water + fat
        return np.where(total > 1e-6, fat / np.maximum(total, 1e-6), 0.0).astype(np.float32)
    return (water + fat).astype(np.float32)


if __name__ == "__main__":
    try:
        from .phantom import create_brain_phantom
        from .tissues import get_tissues
    except ImportError:
        from phantom import create_brain_phantom
        from tissues import get_tissues

    phantom = create_brain_phantom()
    tissues = get_tissues("3T")
    w = simulate_dixon(phantom, tissues, mode="water")
    f = simulate_dixon(phantom, tissues, mode="fat")
    ip = simulate_dixon(phantom, tissues, mode="in_phase")
    op = simulate_dixon(phantom, tissues, mode="opposed_phase")
    ff = simulate_dixon(phantom, tissues, mode="fat_fraction")

    assert w[phantom == 4].max() == 0.0
    assert f[phantom == 3].max() == 0.0
    assert abs(float(ff[phantom == 4].mean()) - 1.0) < 0.05
    assert float(op.mean()) < float(ip.mean())
    print(f"Dixon OK: water_fat={w[phantom==4].max():.3f}, fat_wm={f[phantom==3].max():.3f}, ff_fat={ff[phantom==4].mean():.3f}")
