"""3D brain volume loader and multi-planar (Axial, Coronal, Sagittal) slicer."""

import os

import numpy as np

DATA_PATH = os.path.join(os.path.dirname(__file__), "data", "brainweb_sub04_anat.npy")
_VOLUME_CACHE: tuple[np.ndarray, str] | None = None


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


def load_brain_volume() -> tuple[np.ndarray, str]:
    """Load and cache the 3D BrainWeb volume, or fall back to synthetic 3D."""
    global _VOLUME_CACHE
    if _VOLUME_CACHE is not None:
        return _VOLUME_CACHE

    if os.path.exists(DATA_PATH):
        vol = np.load(DATA_PATH).astype(np.uint8, copy=False)
        _VOLUME_CACHE = (vol, "BrainWeb 3D")
    else:
        _VOLUME_CACHE = (create_synthetic_3d_brain(), "Synthetic 3D")
    return _VOLUME_CACHE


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


if __name__ == "__main__":
    vol, source = load_brain_volume()
    print(f"Loaded {source}: shape={vol.shape}, labels={np.unique(vol).tolist()}")
    for orient in ("axial", "coronal", "sagittal"):
        sl, idx, max_idx = get_slice(vol, orient, None, 256)
        assert sl.shape == (256, 256) and sl.dtype == np.uint8
        assert int(np.count_nonzero(sl)) > 0
        print(f"  {orient}: slice {idx}/{max_idx}, nonzero={np.count_nonzero(sl)}")
