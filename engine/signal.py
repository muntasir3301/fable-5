"""Spin Echo MRI signal equation and voxel-wise simulation."""

import numpy as np

try:
    from .tissues import get_tissues
except ImportError:
    from tissues import get_tissues


def spin_echo_signal(T1: float, T2: float, PD: float, TR: float, TE: float) -> float:
    """Spin Echo signal intensity: PD * (1 - exp(-TR/T1)) * exp(-TE/T2)."""
    return float(PD * (1.0 - np.exp(-TR / T1)) * np.exp(-TE / T2))


def simulate_spin_echo(
    labels: np.ndarray,
    field: str = "3T",
    TR: float = 500.0,
    TE: float = 15.0,
) -> np.ndarray:
    """Compute Spin Echo signal for each pixel in a tissue label map."""
    tissues = get_tissues(field)
    image = np.zeros(labels.shape, dtype=np.float32)

    for label_id, props in tissues.items():
        if props["PD"] == 0.0:
            continue
        sig = spin_echo_signal(float(props["T1"]), float(props["T2"]), float(props["PD"]), TR, TE)
        image[labels == label_id] = sig

    return image


if __name__ == "__main__":
    try:
        from .phantom import create_brain_phantom
    except ImportError:
        from phantom import create_brain_phantom

    phantom = create_brain_phantom()
    for name, tr, te in [("T1w", 500.0, 15.0), ("T2w", 4000.0, 100.0)]:
        img = simulate_spin_echo(phantom, "3T", tr, te)
        print(
            f"{name} (TR={tr}, TE={te}): "
            f"WM={img[phantom == 3].mean():.3f}, "
            f"GM={img[phantom == 2].mean():.3f}, "
            f"CSF={img[phantom == 1].mean():.3f}"
        )
