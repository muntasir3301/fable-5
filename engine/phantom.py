"""2D synthetic brain phantom generator (integer tissue label map)."""

import numpy as np


def create_brain_phantom(size: int = 256) -> np.ndarray:
    """Create a 2D brain phantom with tissue label IDs (0..4)."""
    phantom = np.zeros((size, size), dtype=np.uint8)
    c = size / 2.0
    y, x = np.ogrid[:size, :size]

    # Outer scalp / subcutaneous fat
    scalp = ((x - c) / (0.88 * c)) ** 2 + ((y - c) / (0.78 * c)) ** 2 < 1.0
    phantom[scalp] = 4

    # Subarachnoid CSF ring
    csf_ring = ((x - c) / (0.80 * c)) ** 2 + ((y - c) / (0.70 * c)) ** 2 < 1.0
    phantom[csf_ring] = 1

    # Gray matter cortex
    gm = ((x - c) / (0.74 * c)) ** 2 + ((y - c) / (0.64 * c)) ** 2 < 1.0
    phantom[gm] = 2

    # White matter core
    wm = ((x - c) / (0.54 * c)) ** 2 + ((y - c) / (0.48 * c)) ** 2 < 1.0
    phantom[wm] = 3

    # Lateral ventricles (CSF)
    for sign in (-1.0, 1.0):
        vent = (
            ((x - (c + sign * 0.12 * size)) / (0.06 * size)) ** 2
            + ((y - c) / (0.14 * size)) ** 2
        ) < 1.0
        phantom[vent] = 1

    # Deep gray nuclei (thalamus / caudate)
    for sign in (-1.0, 1.0):
        nuclei = (
            (x - (c + sign * 0.08 * size)) ** 2
            + (y - (c + 0.02 * size)) ** 2
        ) < (0.04 * size) ** 2
        phantom[nuclei] = 2

    return phantom


if __name__ == "__main__":
    p = create_brain_phantom()
    print(f"Phantom shape: {p.shape}, dtype: {p.dtype}")
    print(f"Tissue labels present: {np.unique(p)}")
