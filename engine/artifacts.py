"""Classic MRI artifacts: phase-encode motion ghosting and fat chemical shift."""

import numpy as np


def add_motion_artifact(
    kspace: np.ndarray, amplitude: float = 0.0, cycles: int = 16
) -> np.ndarray:
    """Apply periodic phase error across ky lines to create motion ghosts."""
    if amplitude <= 0.0:
        return kspace
    n = kspace.shape[0]
    ky = np.arange(n, dtype=np.float64)
    phase = (amplitude * 0.4) * np.sin(2.0 * np.pi * cycles * ky / n)
    return kspace * np.exp(1j * phase)[:, None]


def chemical_shift_pixels(
    field: str = "3T", bandwidth_khz: float = 32.0, n_pixels: int = 256
) -> float:
    """Calculate fat-water pixel shift along the frequency-encode axis."""
    b0 = 1.5 if field == "1.5T" else 3.0
    delta_hz = 3.5e-6 * 42.58e6 * b0
    hz_per_px = (max(4.0, bandwidth_khz) * 1000.0) / n_pixels
    return float(delta_hz / hz_per_px)


def add_chemical_shift_artifact(
    image: np.ndarray,
    labels: np.ndarray,
    field: str = "3T",
    bandwidth_khz: float = 32.0,
) -> np.ndarray:
    """Shift fat signal (label 4) along frequency-encode axis (x)."""
    shift = chemical_shift_pixels(field, bandwidth_khz, image.shape[1])
    fat = np.where(labels == 4, image, 0.0)
    water = np.where(labels == 4, 0.0, image)

    lo = int(np.floor(shift))
    frac = shift - lo
    shifted_fat = (1.0 - frac) * np.roll(fat, lo, axis=1) + frac * np.roll(
        fat, lo + 1, axis=1
    )
    return (water + shifted_fat).astype(np.float32)


if __name__ == "__main__":
    try:
        from .kspace import image_to_kspace, kspace_to_image
        from .phantom import create_brain_phantom
        from .signal import simulate_signal
    except ImportError:
        from kspace import image_to_kspace, kspace_to_image
        from phantom import create_brain_phantom
        from signal import simulate_signal

    s3 = chemical_shift_pixels("3T", 32.0, 256)
    s15 = chemical_shift_pixels("1.5T", 32.0, 256)
    print(f"Chemical shift @32kHz: 3T={s3:.2f} px, 1.5T={s15:.2f} px")
    assert abs(s3 - 2.0 * s15) < 1e-6

    phantom = create_brain_phantom()
    img = simulate_signal(phantom, "SE", "3T", 500.0, 15.0)
    ghost = kspace_to_image(add_motion_artifact(image_to_kspace(img), amplitude=3.0))
    bg_ghost = float(ghost[phantom == 0].mean())
    print(f"Motion bg ghost mean: {bg_ghost:.4f}")
    assert bg_ghost > 0.005

    shifted = add_chemical_shift_artifact(img, phantom, "3T", 16.0)
    print(f"Chem shift max: clean={img.max():.3f}, shifted={shifted.max():.3f}")
    assert shifted.max() > img.max()
