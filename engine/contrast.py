"""Focal brain pathology painting, Gadolinium T1 shortening, and spectral fat saturation."""

import numpy as np

PATHOLOGY_LABELS: dict[str, int] = {
    "ms": 23,
    "stroke": 24,
    "hemorrhage": 25,
    "tumor": 26,
}

PATHOLOGY_RADII: dict[str, float] = {
    "ms": 0.025,
    "stroke": 0.050,
    "hemorrhage": 0.035,
    "tumor": 0.055,
}

_MS_OFFSETS = [(0, 0), (-2, -14), (-13, 4), (11, 9), (-7, -8), (14, -4)]

GD_R1_MS = 4.5e-3  # (mmol/kg)^-1 * ms^-1 at 3T
GD_TISSUE_FRACTION: dict[int, float] = {
    1: 0.30,
    2: 0.05,
    3: 0.05,
    4: 0.60,
    5: 0.10,
    6: 0.25,
    7: 0.45,
    8: 0.55,
    9: 0.80,
    11: 0.95,
    13: 0.05,
    14: 0.20,
    15: 0.05,
    16: 0.05,
    17: 0.30,
    18: 0.15,
    19: 0.55,
    20: 0.40,
    21: 0.45,
    22: 0.05,
    26: 0.85,
}


def _pathology_center(wm_slice: np.ndarray, kind: str) -> tuple[int, int, int] | None:
    ys, xs = np.where(wm_slice)
    if len(ys) == 0:
        return None
    cy = int(ys.min() + 0.40 * (ys.max() - ys.min()))
    row_xs = xs[ys == cy] if np.any(ys == cy) else xs
    cx = int(np.percentile(row_xs, 72))
    r = max(3, int(round(min(wm_slice.shape) * PATHOLOGY_RADII[kind])))
    return cy, cx, r


def paint_pathology_3d(volume: np.ndarray, kind: str) -> np.ndarray:
    """Return a copy of the 3D brain volume with a focal lesion painted into white matter."""
    if kind not in PATHOLOGY_LABELS:
        return volume

    wm = volume == 3
    z = volume.shape[0] // 2
    center = _pathology_center(wm[z], kind)
    if center is None:
        return volume

    cy, cx, r = center
    vol = volume.copy()
    zz, yy, xx = np.ogrid[: vol.shape[0], : vol.shape[1], : vol.shape[2]]
    label = PATHOLOGY_LABELS[kind]
    offsets = _MS_OFFSETS if kind == "ms" else [(0, 0)]
    for dy, dx in offsets:
        d2 = (zz - z) ** 2 + (yy - (cy + dy)) ** 2 + (xx - (cx + dx)) ** 2
        vol[(d2 <= r * r) & wm] = label
    return vol


def paint_pathology_2d(labels: np.ndarray, kind: str) -> np.ndarray:
    """Paint a focal pathology into 2D white matter (for 2D phantom mode)."""
    if kind not in PATHOLOGY_LABELS:
        return labels

    wm = labels == 3
    center = _pathology_center(wm, kind)
    if center is None:
        return labels

    cy, cx, r = center
    out = labels.copy()
    yy, xx = np.ogrid[: out.shape[0], : out.shape[1]]
    label = PATHOLOGY_LABELS[kind]
    offsets = _MS_OFFSETS if kind == "ms" else [(0, 0)]
    for dy, dx in offsets:
        d2 = (yy - (cy + dy)) ** 2 + (xx - (cx + dx)) ** 2
        out[(d2 <= r * r) & wm] = label
    return out


def apply_gadolinium(tissues: dict[int, dict], dose: float = 0.0) -> dict[int, dict]:
    """Return a copy of tissue properties with T1 shortened by Gadolinium contrast."""
    if dose <= 0.0:
        return tissues

    out: dict[int, dict] = {}
    for label, props in tissues.items():
        updated = dict(props)
        frac = GD_TISSUE_FRACTION.get(label, 0.0)
        if frac > 0.0 and float(updated["T1"]) > 0.0:
            t1 = float(updated["T1"])
            updated["T1"] = round(1.0 / (1.0 / t1 + GD_R1_MS * dose * frac), 1)
        out[label] = updated
    return out


def apply_fat_sat(
    image: np.ndarray, labels: np.ndarray, residual: float = 0.1
) -> np.ndarray:
    """Apply spectral (CHESS) fat suppression to fat tissue (label 4)."""
    if image.shape != labels.shape or not np.any(labels == 4):
        return image
    out = image.copy()
    out[labels == 4] *= float(residual)
    return out


if __name__ == "__main__":
    try:
        from .phantom import create_brain_phantom
        from .signal import simulate_signal
        from .tissues import get_tissues
    except ImportError:
        from phantom import create_brain_phantom
        from signal import simulate_signal
        from tissues import get_tissues

    base = get_tissues("3T")
    post = apply_gadolinium(base, 0.2)
    print(f"Tumour T1: pre={base[26]['T1']} ms -> post={post[26]['T1']} ms")
    assert post[26]["T1"] < base[26]["T1"] * 0.6

    p2d = paint_pathology_2d(create_brain_phantom(), "tumor")
    assert np.any(p2d == 26)
    img = simulate_signal(p2d, "SE", "3T", 500.0, 15.0, tissues=post)
    fs = apply_fat_sat(img, p2d)
    assert fs[p2d == 4].mean() < img[p2d == 4].mean() * 0.2
    print("contrast.py checks passed.")
