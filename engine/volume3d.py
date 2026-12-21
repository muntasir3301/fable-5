"""Multi-region 3D volume loader and multi-planar (Axial, Coronal, Sagittal) slicer."""

import os

import numpy as np

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
REGION_FILES: dict[str, tuple[str, str, bool]] = {
    "brain3d": ("brainweb_sub04_anat.npy", "BrainWeb 3D", False),
    "spine3d": ("spine_atlas.npy", "SPIDER Spine 3D", True),
    "knee3d": ("knee_atlas.npy", "KneeBones 3D", True),
    "abdomen3d": ("abdomen_atlas.npy", "TotalSeg Abdomen 3D", True),
}
_VOLUME_CACHE: dict[str, tuple[np.ndarray, str]] = {}
_SCOUT_LUT: np.ndarray | None = None


def _build_scout_lut() -> np.ndarray:
    """Build a cached T1w-like uint8 lookup table for instant scout rendering."""
    global _SCOUT_LUT
    if _SCOUT_LUT is not None:
        return _SCOUT_LUT
    try:
        from .signal import spin_echo_signal
        from .tissues import get_tissues
    except ImportError:
        from signal import spin_echo_signal
        from tissues import get_tissues

    tissues = get_tissues("3T")
    vals = np.zeros(256, dtype=np.float32)
    for label_id, props in tissues.items():
        if props["PD"] == 0.0:
            continue
        vals[label_id] = spin_echo_signal(
            float(props["T1"]), float(props["T2"]), float(props["PD"]), 500.0, 15.0
        )
    vmax = float(vals.max()) or 1.0
    _SCOUT_LUT = np.clip((vals / vmax) * 255.0, 0, 255).astype(np.uint8)
    return _SCOUT_LUT


def _slice_fit_box(h: int, w: int, size: int) -> list[float]:
    """Return normalized [x, y, w, h] box matching fit_slice_square placement."""
    side = float(max(h, w, size))
    y0 = (side - h) // 2
    x0 = (side - w) // 2
    return [x0 / side, y0 / side, w / side, h / side]


def create_synthetic_3d_brain(shape: tuple[int, int, int] = (128, 128, 128)) -> np.ndarray:
    """Create a pure-NumPy 3D ellipsoid brain phantom fallback (axes: Z, Y, X)."""
    nz, ny, nx = shape
    vol = np.zeros(shape, dtype=np.uint8)
    cz, cy, cx = nz / 2.0, ny / 2.0, nx / 2.0
    z, y, x = np.ogrid[:nz, :ny, :nx]

    layers = [
        (4, 0.86, 0.88, 0.84),  # Scalp / fat
        (5, 0.80, 0.82, 0.78),  # Skull
        (1, 0.76, 0.78, 0.74),  # Subarachnoid CSF
        (2, 0.70, 0.72, 0.68),  # Gray matter
        (3, 0.54, 0.56, 0.52),  # White matter
    ]
    for label, rz, ry, rx in layers:
        mask = (
            ((z - cz) / (cz * rz)) ** 2
            + ((y - cy) / (cy * ry)) ** 2
            + ((x - cx) / (cx * rx)) ** 2
        ) < 1.0
        vol[mask] = label

    for sign in (-1.0, 1.0):
        vent = (
            ((z - cz) / (nz * 0.10)) ** 2
            + ((y - cy) / (ny * 0.14)) ** 2
            + ((x - (cx + sign * nx * 0.08)) / (nx * 0.05)) ** 2
        ) < 1.0
        vol[vent] = 1

    return vol


def load_region_volume(region: str = "brain3d") -> tuple[np.ndarray, str]:
    """Load and cache the requested 3D anatomical atlas, or fall back to synthetic 3D."""
    key = region if region in REGION_FILES else "brain3d"
    if key in _VOLUME_CACHE:
        return _VOLUME_CACHE[key]

    filename, source_label, flip_x = REGION_FILES[key]
    path = os.path.join(DATA_DIR, filename)
    if os.path.exists(path):
        vol = np.load(path).astype(np.uint8, copy=False)
        if flip_x:
            vol = np.ascontiguousarray(np.flip(vol, axis=2))
        _VOLUME_CACHE[key] = (vol, source_label)
    else:
        _VOLUME_CACHE[key] = (create_synthetic_3d_brain(), "Synthetic 3D")
    return _VOLUME_CACHE[key]


def load_brain_volume() -> tuple[np.ndarray, str]:
    """Backward-compatible alias for loading the 3D brain volume."""
    return load_region_volume("brain3d")


def max_slice_index(volume: np.ndarray, orientation: str = "axial") -> int:
    """Return the highest valid slice index for the requested plane."""
    if orientation == "coronal":
        return volume.shape[1] - 1
    if orientation == "sagittal":
        return volume.shape[2] - 1
    return volume.shape[0] - 1


def fit_slice_square(sl: np.ndarray, size: int = 256) -> np.ndarray:
    """Center-pad a 2D slice into a square (size x size) buffer without distortion."""
    h, w = sl.shape
    if size >= max(h, w):
        out = np.zeros((size, size), dtype=np.uint8)
        y0 = (size - h) // 2
        x0 = (size - w) // 2
        out[y0 : y0 + h, x0 : x0 + w] = sl
        return out

    side = max(h, w)
    padded = np.zeros((side, side), dtype=np.uint8)
    y0 = (side - h) // 2
    x0 = (side - w) // 2
    padded[y0 : y0 + h, x0 : x0 + w] = sl
    idx = np.linspace(0, side - 1, size).astype(int)
    return padded[np.ix_(idx, idx)]


def get_slice(
    volume: np.ndarray,
    orientation: str = "axial",
    slice_idx: int | None = None,
    size: int = 256,
) -> tuple[np.ndarray, int, int]:
    """Extract a clinically oriented square 2D slice for canvas display."""
    if orientation not in ("axial", "coronal", "sagittal"):
        orientation = "axial"

    max_idx = max_slice_index(volume, orientation)
    idx = max_idx // 2 if slice_idx is None or slice_idx < 0 else int(slice_idx)
    idx = max(0, min(max_idx, idx))

    if orientation == "coronal":
        raw = np.flipud(volume[:, idx, :])
    elif orientation == "sagittal":
        raw = np.flipud(np.fliplr(volume[:, :, idx]))
    else:
        raw = np.flipud(volume[idx, :, :])

    return fit_slice_square(raw, size), idx, max_idx


def get_scout_triad(
    region: str = "brain3d",
    z: int | None = None,
    y: int | None = None,
    x: int | None = None,
    size: int = 128,
) -> dict:
    """Return Axial, Coronal, and Sagittal T1w-like scout images plus placement boxes."""
    size = max(64, min(256, int(size)))
    key = region if region in REGION_FILES else "brain3d"
    vol, source = load_region_volume(key)
    nz, ny, nx = vol.shape

    cz = nz // 2 if z is None or z < 0 else max(0, min(nz - 1, int(z)))
    cy = ny // 2 if y is None or y < 0 else max(0, min(ny - 1, int(y)))
    cx = nx // 2 if x is None or x < 0 else max(0, min(nx - 1, int(x)))
    lut = _build_scout_lut()

    ax, _, _ = get_slice(vol, "axial", cz, size)
    cor, _, _ = get_slice(vol, "coronal", cy, size)
    sag, _, _ = get_slice(vol, "sagittal", cx, size)

    return {
        "anatomy": key,
        "source": source,
        "size": size,
        "shape": [nz, ny, nx],
        "coords": {"axial": cz, "coronal": cy, "sagittal": cx},
        "planes": {
            "axial": {"image": lut[ax], "box": _slice_fit_box(ny, nx, size)},
            "coronal": {"image": lut[cor], "box": _slice_fit_box(nz, nx, size)},
            "sagittal": {"image": lut[sag], "box": _slice_fit_box(nz, ny, size)},
        },
    }


if __name__ == "__main__":
    for reg in REGION_FILES:
        vol, source = load_region_volume(reg)
        print(f"Loaded {reg} ({source}): shape={vol.shape}, labels={np.unique(vol).tolist()}")
        for orient in ("axial", "coronal", "sagittal"):
            sl, idx, max_idx = get_slice(vol, orient, None, 256)
            assert sl.shape == (256, 256) and sl.dtype == np.uint8
            assert int(np.count_nonzero(sl)) > 0
            print(f"  {orient}: slice {idx}/{max_idx}, nonzero={np.count_nonzero(sl)}")

    triad = get_scout_triad("brain3d", size=128)
    for plane in ("axial", "coronal", "sagittal"):
        img = triad["planes"][plane]["image"]
        assert img.shape == (128, 128) and img.dtype == np.uint8 and np.any(img > 0)
    print(f"get_scout_triad OK: shape={triad['shape']}, coords={triad['coords']}")
